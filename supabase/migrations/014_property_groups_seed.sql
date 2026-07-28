-- ============================================================
-- 014: Property groups (public schema) + seed
-- pgo_shared has no property_groups view, but an EMPTY groups list
-- would blank the dashboard's Delinquency view (it drops every
-- property without a market — bpos-dashboard.html buildMarketIndex).
-- So groups live here as an editable table; the bq-dashboard edge
-- function serves {type:'property_groups'} from this table via the
-- service role (mapping fixes need no redeploy).
--
-- group_name values MUST match MARKET_MAPPING in bpos-dashboard.html
-- (yes, "MANHATTEN" is intentionally misspelled — it matches the
-- Buildium source data the frontend expects).
--
-- Seed rules (2026-07-29, from pgo_shared property_name suffixes):
--   '- SD -'        → PGO - Sioux Falls
--   '- KC -'        → Kansas City
--   '- Manhattan -' → PGO ONLY - MANHATTEN
--   Estrella at Kiest, Sierra Gardens → PGO - Texas
--   everything else → PGO - Omaha  (⚠ pending Collin's confirmation)
-- ============================================================

CREATE TABLE IF NOT EXISTS public.property_groups (
  group_id       INTEGER NOT NULL,
  group_name     TEXT NOT NULL,
  property_id    INTEGER NOT NULL,
  property_name  TEXT NOT NULL,
  PRIMARY KEY (group_name, property_id)
);

ALTER TABLE public.property_groups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "pg_select_all" ON public.property_groups;
CREATE POLICY "pg_select_all"
  ON public.property_groups FOR SELECT
  TO anon, authenticated
  USING (true);

-- Writes: service role / SQL editor only (no client write policy).

INSERT INTO public.property_groups (group_id, group_name, property_id, property_name) VALUES
  -- PGO - Sioux Falls (suffix '- SD -')
  (3, 'PGO - Sioux Falls', 179734, 'Bancroft Place Apartments - SD - PGO'),
  (3, 'PGO - Sioux Falls', 179774, 'Boulder Pointe Townhomes - SD - PGO'),
  (3, 'PGO - Sioux Falls', 179731, 'Eagle Creek Apartments - SD - PGO'),
  (3, 'PGO - Sioux Falls', 179783, 'Judee Estates - SD - PGO'),
  (3, 'PGO - Sioux Falls', 179733, 'Maple Park Apartments - SD - PGO'),
  (3, 'PGO - Sioux Falls', 183639, 'The Enclave Townhomes - SD - PGO'),
  (3, 'PGO - Sioux Falls', 180484, 'The Greenway Townhomes 1 - SD - PGO'),
  (3, 'PGO - Sioux Falls', 180485, 'The Greenway Townhomes 2 - SD - PGO'),
  (3, 'PGO - Sioux Falls', 179815, 'The Landmark on Dakota - SD - PGO'),
  (3, 'PGO - Sioux Falls', 179754, 'The Preserve - SD - PGO'),
  -- Kansas City (suffix '- KC -')
  (4, 'Kansas City', 172326, '321 Townhomes - KC - PGO'),
  (4, 'Kansas City', 171268, 'Tall Oaks - KC - PGO'),
  -- PGO ONLY - MANHATTEN (suffix '- Manhattan -')
  (5, 'PGO ONLY - MANHATTEN', 169407, 'College Heights - Manhattan - PGO'),
  (5, 'PGO ONLY - MANHATTEN', 170274, 'Park Place - Manhattan - PGO'),
  (5, 'PGO ONLY - MANHATTEN', 170310, 'The Todd - Manhattan - PGO'),
  -- PGO - Texas
  (2, 'PGO - Texas', 173177, 'Estrella at Kiest - PGO'),
  (2, 'PGO - Texas', 173176, 'Sierra Gardens - PGO'),
  -- PGO - Omaha (default — confirm with Collin)
  (1, 'PGO - Omaha', 169240, '1003-1005 Avenue K - PGO'),
  (1, 'PGO - Omaha', 168773, '102 N. 38th Ave. - PGO'),
  (1, 'PGO - Omaha', 169285, '3004 Marcy Street - PGO'),
  (1, 'PGO - Omaha', 168858, '504-604 Cordes Dr. - PGO'),
  (1, 'PGO - Omaha', 168856, '5617 S. 77th St. Ralston - PGO'),
  (1, 'PGO - Omaha', 175404, '60th Street Duplexes - PGO'),
  (1, 'PGO - Omaha', 168859, '9445-9449 J St. - PGO'),
  (1, 'PGO - Omaha', 178316, 'Benson Place Apartments - PGO'),
  (1, 'PGO - Omaha', 180254, 'Brent Village - PGO'),
  (1, 'PGO - Omaha', 178580, 'Cedar Haven Duplexes - PGO'),
  (1, 'PGO - Omaha', 168862, 'Copperleaf - PGO'),
  (1, 'PGO - Omaha', 176940, 'Heston Pointe - PGO'),
  (1, 'PGO - Omaha', 169167, 'Langston Apartments - PGO'),
  (1, 'PGO - Omaha', 175401, 'Liv on 68th - PGO'),
  (1, 'PGO - Omaha', 179751, 'Modern Heights - PGO'),
  (1, 'PGO - Omaha', 168871, 'Patrick''s Place - PGO'),
  (1, 'PGO - Omaha', 168879, 'Sandra Ann - PGO'),
  (1, 'PGO - Omaha', 173174, 'The Beverly Apartments - PGO'),
  (1, 'PGO - Omaha', 182753, 'The Cass Apartments - PGO'),
  (1, 'PGO - Omaha', 168885, 'The Vincent 107 - PGO'),
  (1, 'PGO - Omaha', 168790, 'Venice - PGO'),
  (1, 'PGO - Omaha', 168784, 'Villa Blanca Apartments - PGO')
ON CONFLICT (group_name, property_id) DO UPDATE
  SET property_name = EXCLUDED.property_name, group_id = EXCLUDED.group_id;
