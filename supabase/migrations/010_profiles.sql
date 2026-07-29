-- ============================================================
-- 010: BPOS user profiles (public schema)
-- Migration of pmt.profiles (001) → public.profiles for the
-- eynyikwfntrpgqkcslzv project. The client (index.html) and the
-- manage-users edge function both target this shape:
--   lowercase roles, name/initials/properties/avatar_bg/status.
--
-- RLS NOTE (deliberate divergence from 001):
--   001's "Admins can read all profiles" policy SELECTed profiles
--   inside a profiles policy → Postgres infinite-recursion error
--   (42P17) that breaks profile reads for EVERYONE. Here we keep
--   only non-recursive own-row policies; all admin operations go
--   through the manage-users edge function (service role, bypasses
--   RLS).
-- ============================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id          UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email       TEXT NOT NULL,
  name        TEXT NOT NULL,
  initials    TEXT NOT NULL DEFAULT '',
  role        TEXT NOT NULL DEFAULT 'read_only'
              CHECK (role IN ('superadmin','admin','asset_manager','underwriter',
                              'property_manager','read_only','dashboard','tracker')),
  properties  JSONB NOT NULL DEFAULT '"all"'::jsonb,
  -- properties: "all" (JSON string) or {groups:[...], properties:[...]}
  status      TEXT NOT NULL DEFAULT 'invited'
              CHECK (status IN ('active','invited','disabled')),
  avatar_bg   TEXT NOT NULL DEFAULT 'linear-gradient(135deg,#3d7fff,#9b7aff)',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Own-row read (index.html fallback path: sb.from('profiles').select().eq('id', uid))
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Own-row update (limited fields enforced at app level)
DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- No INSERT/DELETE policies: only the service role (edge function) writes those.

CREATE OR REPLACE FUNCTION public.handle_profiles_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_profiles_updated ON public.profiles;
CREATE TRIGGER on_profiles_updated
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.handle_profiles_updated_at();

CREATE INDEX IF NOT EXISTS idx_profiles_role  ON public.profiles(role);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles(email);

-- SECURITY DEFINER role lookup for OTHER tables' policies (e.g. unit_turn_approvals).
-- Reading profiles through this function instead of a policy subquery avoids the
-- profiles-policy recursion class entirely.
CREATE OR REPLACE FUNCTION public.current_app_role()
RETURNS TEXT
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid()
$$;

REVOKE ALL ON FUNCTION public.current_app_role() FROM public;
GRANT EXECUTE ON FUNCTION public.current_app_role() TO authenticated, anon;
