-- ============================================================
-- 011: Dashboard historical cache (public schema)
-- One row per (query_type, snapshot_month); payload is the JSONB
-- array of BigQuery rows for that month. Populated only by the
-- bq-dashboard edge function ({action:'cache_type'}, superadmin,
-- service role). Read by bpos-dashboard.html with the publishable
-- key.
--
-- RLS NOTE (deliberate divergence from 002): 002's superadmin
-- write policy SELECTed profiles inside a policy — same recursion
-- class as 001. The edge function is the ONLY writer and uses the
-- service role (bypasses RLS), so no client write policy exists.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.dashboard_historical_cache (
  query_type      TEXT        NOT NULL,
  snapshot_month  TEXT        NOT NULL,          -- 'YYYY-MM'
  payload         JSONB       NOT NULL,          -- rows for this (type, month)
  row_count       INTEGER     NOT NULL DEFAULT 0,
  cached_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  cached_by       UUID        REFERENCES auth.users(id) ON DELETE SET NULL,
  PRIMARY KEY (query_type, snapshot_month)
);

CREATE INDEX IF NOT EXISTS idx_dashboard_cache_type_month
  ON public.dashboard_historical_cache (query_type, snapshot_month);

ALTER TABLE public.dashboard_historical_cache ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "public_read_cache" ON public.dashboard_historical_cache;
CREATE POLICY "public_read_cache"
  ON public.dashboard_historical_cache
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Cache status per query type (for the refresh UI)
CREATE OR REPLACE VIEW public.v_dashboard_cache_status AS
SELECT
  query_type,
  COUNT(*)            AS months_cached,
  MIN(snapshot_month) AS earliest_month,
  MAX(snapshot_month) AS latest_month,
  SUM(row_count)      AS total_rows,
  MAX(cached_at)      AS last_refreshed
FROM public.dashboard_historical_cache
GROUP BY query_type
ORDER BY query_type;

GRANT SELECT ON public.v_dashboard_cache_status TO anon, authenticated;

COMMENT ON TABLE public.dashboard_historical_cache IS
  'Cache of BigQuery results for closed months. Populated via bq-dashboard '
  'edge function action=cache_type (superadmin JWT, service-role write).';
