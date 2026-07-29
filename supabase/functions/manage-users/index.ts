// ════════════════════════════════════════════════════════════════════
// Supabase Edge Function: manage-users
// User CRUD with admin privileges (service role, bypasses RLS).
//
// Contract matches index.html + public.profiles (migration 010):
//   lowercase roles, name / initials / properties / avatar_bg,
//   status invited|active|disabled ("invited" doubles as
//   must-change-password: the client shows the set-password screen
//   until {action:'activate'} flips it to active).
//
// Actions (all POST, caller's user JWT in Authorization):
//   me       → own profile
//   activate { newPassword }               → set password + status:'active'
//   list                                    → all profiles (admin only)
//   create   { email,password,name,role,properties,avatar_bg } (admin only)
//   update   { userId,name?,role?,properties?,avatar_bg?,status?,newPassword? }
//   delete   { userId }                     (admin only)
//
// Deploy: npx supabase functions deploy manage-users --no-verify-jwt
// (the function verifies the JWT itself via auth.getUser).
// ════════════════════════════════════════════════════════════════════

import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const VALID_ROLES = new Set([
  "superadmin", "admin", "asset_manager", "underwriter",
  "property_manager", "read_only", "dashboard", "tracker",
]);
const VALID_STATUSES = new Set(["active", "invited", "disabled"]);

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

/** "Jane van Dam" → "JV" (first letters of the first two words). */
function initialsFrom(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() || "")
    .join("");
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    // ── Verify the caller ──
    const authHeader = req.headers.get("Authorization") || "";
    const token = authHeader.replace(/^Bearer\s+/i, "");
    const { data: { user: caller }, error: callerErr } = await admin.auth.getUser(token);
    if (callerErr || !caller) return json({ error: "Unauthorized" }, 401);

    const { data: callerProfile } = await admin
      .from("profiles")
      .select("*")
      .eq("id", caller.id)
      .single();

    // This project's auth.users is shared with an unrelated app — an auth
    // user with no BPOS profile gets a clean 403, never a 500 (EH-2).
    if (!callerProfile) {
      return json({ error: "Access denied: no profile for this account" }, 403);
    }

    // Server-side enforcement of the disabled state (FF-1): a disabled user
    // still holds valid credentials, so EVERY action must reject here —
    // otherwise "Disabled" in the Users module is cosmetic.
    if (callerProfile.status === "disabled") {
      return json({ error: "Account disabled" }, 403);
    }

    const isAdmin = callerProfile.role === "superadmin" || callerProfile.role === "admin";

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action || "");

    // ── me ──
    if (action === "me") {
      return json({ data: callerProfile });
    }

    // ── activate (first-login password set) ──
    if (action === "activate") {
      // Only a freshly-invited account may activate itself (FF-1): active
      // users have no business here, and disabled users are already
      // rejected above — without this gate a disabled user could flip
      // their own status back to active.
      if (callerProfile.status !== "invited") {
        return json({ error: "Account is not pending activation" }, 403);
      }
      const newPassword = String(body?.newPassword || "");
      if (newPassword.length < 6) {
        return json({ error: "Password must be at least 6 characters" }, 400);
      }
      const { error: pwErr } = await admin.auth.admin.updateUserById(caller.id, {
        password: newPassword,
      });
      if (pwErr) return json({ error: "Password update failed: " + pwErr.message }, 400);

      const { data: profile, error } = await admin
        .from("profiles")
        .update({ status: "active" })
        .eq("id", caller.id)
        .select()
        .single();
      if (error) throw error;
      return json({ data: profile });
    }

    // ── Everything below requires admin ──
    if (!isAdmin) return json({ error: "Admin access required" }, 403);

    // ── list ──
    if (action === "list") {
      const { data: profiles, error } = await admin
        .from("profiles")
        .select("*")
        .order("created_at", { ascending: true });
      if (error) throw error;
      return json({ data: profiles });
    }

    // ── create ──
    if (action === "create") {
      const email = String(body?.email || "").trim().toLowerCase();
      const password = String(body?.password || "");
      const name = String(body?.name || "").trim();
      const role = String(body?.role || "read_only");

      if (!email || !password || !name) {
        return json({ error: "email, password, and name are required" }, 400);
      }
      if (password.length < 6) {
        return json({ error: "Password must be at least 6 characters" }, 400);
      }
      if (!VALID_ROLES.has(role)) {
        return json({ error: `Invalid role: ${role}` }, 400);
      }
      if (role === "superadmin" && callerProfile?.role !== "superadmin") {
        return json({ error: "Only superadmin can create superadmin users" }, 403);
      }

      const { data: authData, error: authErr } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      if (authErr) return json({ error: authErr.message }, 400);

      const { data: profile, error: profErr } = await admin
        .from("profiles")
        .insert({
          id: authData.user.id,
          email,
          name,
          initials: initialsFrom(name),
          role,
          properties: body?.properties ?? "all",
          status: "invited",
          avatar_bg: body?.avatar_bg || "linear-gradient(135deg,#3d7fff,#9b7aff)",
        })
        .select()
        .single();

      if (profErr) {
        // Rollback the auth user so the email isn't orphaned.
        await admin.auth.admin.deleteUser(authData.user.id);
        throw profErr;
      }
      return json({ data: profile });
    }

    // ── update ──
    if (action === "update") {
      const userId = String(body?.userId || "");
      if (!userId) return json({ error: "userId is required" }, 400);

      const { data: targetProfile } = await admin
        .from("profiles")
        .select("*")
        .eq("id", userId)
        .single();
      if (!targetProfile) return json({ error: "User not found" }, 404);
      if (targetProfile.role === "superadmin" && callerProfile.role !== "superadmin") {
        return json({ error: "Cannot modify superadmin" }, 403);
      }

      // Validate the password BEFORE any write (FF-5): a short password must
      // 400 with nothing committed, not be silently dropped mid-update.
      let newPassword: string | null = null;
      if (body.newPassword !== undefined && body.newPassword !== null && body.newPassword !== "") {
        newPassword = String(body.newPassword);
        if (newPassword.length < 6) {
          return json({ error: "Password must be at least 6 characters" }, 400);
        }
      }

      const updates: Record<string, unknown> = {};
      if (body.name !== undefined) {
        const name = String(body.name).trim();
        if (!name) return json({ error: "name cannot be empty" }, 400);
        updates.name = name;
        updates.initials = initialsFrom(name);
      }
      if (body.role !== undefined) {
        const role = String(body.role);
        if (!VALID_ROLES.has(role)) return json({ error: `Invalid role: ${role}` }, 400);
        if (role === "superadmin" && callerProfile.role !== "superadmin") {
          return json({ error: "Only superadmin can grant superadmin" }, 403);
        }
        updates.role = role;
      }
      if (body.properties !== undefined) updates.properties = body.properties;
      if (body.avatar_bg !== undefined) updates.avatar_bg = String(body.avatar_bg);
      if (body.status !== undefined) {
        const status = String(body.status);
        if (!VALID_STATUSES.has(status)) return json({ error: `Invalid status: ${status}` }, 400);
        updates.status = status;
      }

      // Password FIRST, then profile (FF-5): if the password change fails,
      // nothing has been committed and the 400 is fully truthful. If the
      // profile write then fails, say so explicitly instead of pretending
      // the whole update failed.
      if (newPassword) {
        const { error: pwErr } = await admin.auth.admin.updateUserById(userId, {
          password: newPassword,
        });
        if (pwErr) return json({ error: "Password update failed: " + pwErr.message }, 400);
      }

      let profile = targetProfile;
      if (Object.keys(updates).length) {
        const { data, error } = await admin
          .from("profiles")
          .update(updates)
          .eq("id", userId)
          .select()
          .single();
        if (error) {
          console.error("manage-users update: profile write failed:", error);
          return json({
            error: "Profile update failed",
            ...(newPassword ? { warning: "The password WAS updated before this failure" } : {}),
          }, 500);
        }
        profile = data;
      }

      return json({ data: profile });
    }

    // ── delete ──
    if (action === "delete") {
      const userId = String(body?.userId || "");
      if (!userId) return json({ error: "userId is required" }, 400);

      // Self-delete guard (FF-2): the client only blocks this UI-side.
      if (userId === caller.id) {
        return json({ error: "Cannot delete your own account" }, 403);
      }

      const { data: targetProfile } = await admin
        .from("profiles")
        .select("role")
        .eq("id", userId)
        .single();
      // No profile → 404, and NEVER touch auth.users (FF-2): this project's
      // auth.users is shared with an unrelated app, so an unknown UUID may
      // be one of that app's logins.
      if (!targetProfile) return json({ error: "User not found" }, 404);
      if (targetProfile.role === "superadmin") {
        return json({ error: "Cannot delete superadmin" }, 403);
      }

      const { error: profErr } = await admin.from("profiles").delete().eq("id", userId);
      if (profErr) throw profErr;

      const { error: authErr } = await admin.auth.admin.deleteUser(userId);
      if (authErr) {
        // Report the partial state truthfully (EH-3) — a login-capable auth
        // user with no profile is exactly the shape FF-2/EH-2 guard against.
        console.error("manage-users delete: auth user deletion failed:", authErr.message);
        return json({
          success: false,
          error: "Profile removed, but the user's login could not be deleted",
        }, 500);
      }

      return json({ success: true });
    }

    return json({ error: "Unknown action: " + action }, 400);
  } catch (err) {
    // Never leak raw Postgres/driver detail to clients (EH-1).
    console.error("manage-users unhandled error:", err);
    return json({ error: "Internal server error" }, 500);
  }
});
