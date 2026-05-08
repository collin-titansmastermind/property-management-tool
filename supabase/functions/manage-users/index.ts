// Supabase Edge Function: manage-users
// Handles user CRUD with admin privileges (service_role key)
// Deploy: supabase functions deploy manage-users --no-verify-jwt
// All profile data lives in the "pmt" schema (Prisma-managed table).

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0"

const SUPABASE_URL = Deno.env.get('SUPABASE_URL') || '';
const SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

/** Helper: get a Supabase client that targets the "pmt" schema. */
function pmtClient() {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
    db: { schema: 'pmt' },
  });
}

/** Helper: get a Supabase client for auth-only operations (default schema). */
function authClient() {
  return createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const auth = authClient();
    const db = pmtClient();

    // Verify the caller is authenticated
    const authHeader = req.headers.get('Authorization') || '';
    const token = authHeader.replace('Bearer ', '');

    const { data: { user: caller }, error: callerErr } = await auth.auth.getUser(token);
    if (callerErr || !caller) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    const { data: callerProfile } = await db
      .from('profiles')
      .select('role')
      .eq('id', caller.id)
      .single();

    const isAdmin = callerProfile?.role === 'SUPERADMIN' || callerProfile?.role === 'ADMIN';

    const body = await req.json();
    const { action } = body;

    // ── LIST USERS ──
    if (action === 'list') {
      if (!isAdmin) {
        return new Response(JSON.stringify({ error: 'Admin access required' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }
      const { data: profiles, error } = await db
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;
      return new Response(JSON.stringify({ data: profiles }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // ── GET OWN PROFILE ──
    if (action === 'me') {
      const { data: profile, error } = await db
        .from('profiles')
        .select('*')
        .eq('id', caller.id)
        .single();

      if (error) throw error;
      return new Response(JSON.stringify({ data: profile }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // ── ACTIVATE OWN PROFILE (first login password set) ──
    if (action === 'activate') {
      const { data: profile, error } = await db
        .from('profiles')
        .update({ status: 'ACTIVE', must_change_password: false })
        .eq('id', caller.id)
        .select()
        .single();

      if (error) throw error;

      // Also update the password if provided
      if (body.newPassword && body.newPassword.length >= 6) {
        const { error: pwErr } = await auth.auth.admin.updateUserById(caller.id, {
          password: body.newPassword,
        });
        if (pwErr) console.warn('Password update failed:', pwErr.message);
      }

      return new Response(JSON.stringify({ data: profile }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // ── CREATE USER ──
    if (action === 'create') {
      if (!isAdmin) {
        return new Response(JSON.stringify({ error: 'Admin access required' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const { email, password, firstName, lastName, role, propertyAccess } = body;
      if (!email || !password || !firstName || !lastName) {
        return new Response(JSON.stringify({ error: 'email, password, firstName, and lastName are required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Prevent non-superadmin from creating superadmin
      if (role === 'SUPERADMIN' && callerProfile?.role !== 'SUPERADMIN') {
        return new Response(JSON.stringify({ error: 'Only superadmin can create superadmin users' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Create auth user (skip email confirmation)
      const { data: authData, error: authErr } = await auth.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });

      if (authErr) {
        return new Response(JSON.stringify({ error: authErr.message }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Create profile in pmt.profiles
      const { data: profile, error: profErr } = await db
        .from('profiles')
        .insert({
          id: authData.user.id,
          email: email.toLowerCase(),
          first_name: firstName,
          last_name: lastName,
          role: role || 'READ_ONLY',
          property_access: propertyAccess ?? null,
          status: 'INVITED',
          must_change_password: true,
        })
        .select()
        .single();

      if (profErr) {
        // Rollback: delete the auth user if profile creation fails
        await auth.auth.admin.deleteUser(authData.user.id);
        throw profErr;
      }

      return new Response(JSON.stringify({ data: profile }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // ── UPDATE USER ──
    if (action === 'update') {
      if (!isAdmin) {
        return new Response(JSON.stringify({ error: 'Admin access required' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const { userId, firstName, lastName, role, propertyAccess, status, newPassword } = body;
      if (!userId) {
        return new Response(JSON.stringify({ error: 'userId is required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Check target user's role
      const { data: targetProfile } = await db
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      // Prevent non-superadmin from modifying superadmin
      if (targetProfile?.role === 'SUPERADMIN' && callerProfile?.role !== 'SUPERADMIN') {
        return new Response(JSON.stringify({ error: 'Cannot modify superadmin' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Build update object using Prisma column names
      const updates: Record<string, unknown> = {};
      if (firstName !== undefined) updates.first_name = firstName;
      if (lastName !== undefined) updates.last_name = lastName;
      if (role !== undefined) updates.role = role;
      if (propertyAccess !== undefined) updates.property_access = propertyAccess;
      if (status !== undefined) updates.status = status;

      const { data: profile, error } = await db
        .from('profiles')
        .update(updates)
        .eq('id', userId)
        .select()
        .single();

      if (error) throw error;

      // Update password if provided
      if (newPassword && newPassword.length >= 6) {
        const { error: pwErr } = await auth.auth.admin.updateUserById(userId, {
          password: newPassword,
        });
        if (pwErr) console.warn('Password update failed:', pwErr.message);
      }

      return new Response(JSON.stringify({ data: profile }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // ── DELETE USER ──
    if (action === 'delete') {
      if (!isAdmin) {
        return new Response(JSON.stringify({ error: 'Admin access required' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const { userId } = body;
      if (!userId) {
        return new Response(JSON.stringify({ error: 'userId is required' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Check target user's role
      const { data: targetProfile } = await db
        .from('profiles')
        .select('role')
        .eq('id', userId)
        .single();

      if (targetProfile?.role === 'SUPERADMIN') {
        return new Response(JSON.stringify({ error: 'Cannot delete superadmin' }), {
          status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      // Delete profile first, then auth user
      const { error: profErr } = await db
        .from('profiles')
        .delete()
        .eq('id', userId);

      if (profErr) throw profErr;

      const { error: authErr } = await auth.auth.admin.deleteUser(userId);
      if (authErr) console.warn('Auth user deletion failed:', authErr.message);

      return new Response(JSON.stringify({ success: true }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    return new Response(JSON.stringify({ error: 'Unknown action: ' + action }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (err) {
    return new Response(JSON.stringify({ error: (err as Error).message || 'Internal error' }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
