-- ============================================================
-- 012: Budget-tracker tables (public schema)
-- Recreates the six tables bpos-tracking.html / bpos-db.js use via
-- PostgREST with the publishable (anon) key. Column lists match the
-- 2026-07-29 export of the old project (hpsvhffjebeuqutwpkaa) row
-- for row so UUIDs and FKs import verbatim.
--
-- RLS: parity with the old project's verified live behavior —
-- anon + authenticated read/write on all six tables. Tightening is
-- deliberately out of scope: the tracker writes with the
-- publishable key (no user JWT) and would break otherwise.
-- ============================================================

-- ── properties ──────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.properties (
  id                     UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                   TEXT NOT NULL,
  address                TEXT,
  units                  INTEGER NOT NULL DEFAULT 0,
  pm                     TEXT,
  market                 TEXT,
  type                   TEXT,
  buildium_property_id   TEXT,
  buildium_property_ids  TEXT[],
  created_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── budgets ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.budgets (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id    UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  year           INTEGER NOT NULL,
  income_lines   JSONB NOT NULL DEFAULT '[]'::jsonb,
  expense_lines  JSONB NOT NULL DEFAULT '[]'::jsonb,
  nonop_lines    JSONB NOT NULL DEFAULT '[]'::jsonb,
  capex_budget   NUMERIC NOT NULL DEFAULT 0,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (property_id, year)   -- tracker upserts with on_conflict=property_id,year
);

-- ── actuals ─────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.actuals (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id     UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  year            INTEGER NOT NULL,
  month           INTEGER NOT NULL,
  income_values   JSONB NOT NULL DEFAULT '[]'::jsonb,
  expense_values  JSONB NOT NULL DEFAULT '[]'::jsonb,
  nonop_values    JSONB NOT NULL DEFAULT '[]'::jsonb,
  capex_spent     NUMERIC NOT NULL DEFAULT 0,
  occupancy       NUMERIC NOT NULL DEFAULT 0,
  collections     NUMERIC NOT NULL DEFAULT 0,
  unit_rents      JSONB NOT NULL DEFAULT '[]'::jsonb,
  source          TEXT,
  uploaded_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (property_id, year, month)
);

-- ── noi_history ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.noi_history (
  id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id  UUID NOT NULL REFERENCES public.properties(id) ON DELETE CASCADE,
  year         INTEGER NOT NULL,
  month        INTEGER NOT NULL,
  noi          NUMERIC NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (property_id, year, month)
);

-- ── alert_log ───────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.alert_log (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  property_id    UUID REFERENCES public.properties(id) ON DELETE CASCADE,
  severity       TEXT,
  category       TEXT,
  message        TEXT,
  threshold_key  TEXT,
  variance_pct   NUMERIC,
  budget_val     NUMERIC,
  actual_val     NUMERIC,
  dismissed      BOOLEAN NOT NULL DEFAULT false,
  resolved       BOOLEAN NOT NULL DEFAULT false,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_alert_log_dismissed_created
  ON public.alert_log (dismissed, created_at DESC);

-- ── alert_thresholds (single row) ───────────────────────────
CREATE TABLE IF NOT EXISTS public.alert_thresholds (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  pace_yellow_pct      NUMERIC NOT NULL DEFAULT 25,
  pace_yellow_enabled  BOOLEAN NOT NULL DEFAULT true,
  pace_red_pct         NUMERIC NOT NULL DEFAULT 30,
  pace_red_enabled     BOOLEAN NOT NULL DEFAULT true,
  noi_miss_pct         NUMERIC NOT NULL DEFAULT 5,
  noi_enabled          BOOLEAN NOT NULL DEFAULT true,
  noi_pace_pct         NUMERIC NOT NULL DEFAULT 5,
  noi_pace_enabled     BOOLEAN NOT NULL DEFAULT true,
  occupancy_min        NUMERIC NOT NULL DEFAULT 86,
  occupancy_enabled    BOOLEAN NOT NULL DEFAULT true,
  income_pace_pct      NUMERIC NOT NULL DEFAULT 5,
  income_pace_enabled  BOOLEAN NOT NULL DEFAULT true,
  expense_pace_pct     NUMERIC NOT NULL DEFAULT 80,
  expense_pace_enabled BOOLEAN NOT NULL DEFAULT true,
  capex_hit_pct        NUMERIC NOT NULL DEFAULT 100,
  capex_enabled        BOOLEAN NOT NULL DEFAULT true,
  capex_pace_pct       NUMERIC NOT NULL DEFAULT 5,
  capex_pace_enabled   BOOLEAN NOT NULL DEFAULT true,
  unit_rent_below_pct  NUMERIC NOT NULL DEFAULT 5,
  unit_rent_enabled    BOOLEAN NOT NULL DEFAULT true,
  collections_min      NUMERIC NOT NULL DEFAULT 95,
  collections_enabled  BOOLEAN NOT NULL DEFAULT false,
  cf_negative_enabled  BOOLEAN NOT NULL DEFAULT true,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── RLS: anon + authenticated read/write (old-project parity) ──
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['properties','budgets','actuals','noi_history','alert_log','alert_thresholds']
  LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_rw_all', t);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR ALL TO anon, authenticated USING (true) WITH CHECK (true)',
      t || '_rw_all', t
    );
  END LOOP;
END $$;
