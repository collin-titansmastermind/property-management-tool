-- ============================================================
-- 013: Unit Turn Board approvals (public schema)
-- Written by bpos-dashboard.html via PostgREST. Reads are public
-- (publishable key); writes require an authenticated user whose
-- profile role can approve turns — matching the UI's error copy:
-- "you may need to log in as superadmin/admin/asset_manager/
-- property_manager."
--
-- Role check uses public.current_app_role() (SECURITY DEFINER,
-- defined in 010) so no policy here ever SELECTs profiles directly
-- (avoids the profiles-policy recursion class).
-- ============================================================

CREATE TABLE IF NOT EXISTS public.unit_turn_approvals (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  buildium_property_id  INTEGER NOT NULL,
  property_name         TEXT NOT NULL DEFAULT '',
  unit_id               INTEGER,
  unit_number           TEXT NOT NULL,
  approved_amount       NUMERIC NOT NULL DEFAULT 0,
  approved_date         DATE NOT NULL,
  scope_notes           TEXT,
  include_hvac          BOOLEAN NOT NULL DEFAULT false,
  approved_by           UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  status                TEXT NOT NULL DEFAULT 'open'
                        CHECK (status IN ('open','closed')),
  closed_at             DATE,
  actual_at_close       NUMERIC,
  actual_at_close_hvac  NUMERIC,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_unit_turn_approvals_prop_unit
  ON public.unit_turn_approvals (buildium_property_id, unit_number);

ALTER TABLE public.unit_turn_approvals ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "uta_select_all" ON public.unit_turn_approvals;
CREATE POLICY "uta_select_all"
  ON public.unit_turn_approvals FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "uta_insert_approvers" ON public.unit_turn_approvals;
CREATE POLICY "uta_insert_approvers"
  ON public.unit_turn_approvals FOR INSERT
  TO authenticated
  WITH CHECK (public.current_app_role() IN ('superadmin','admin','asset_manager','property_manager'));

DROP POLICY IF EXISTS "uta_update_approvers" ON public.unit_turn_approvals;
CREATE POLICY "uta_update_approvers"
  ON public.unit_turn_approvals FOR UPDATE
  TO authenticated
  USING (public.current_app_role() IN ('superadmin','admin','asset_manager','property_manager'))
  WITH CHECK (public.current_app_role() IN ('superadmin','admin','asset_manager','property_manager'));
