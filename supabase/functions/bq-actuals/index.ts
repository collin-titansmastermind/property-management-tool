// ════════════════════════════════════════════════════════════════════
// Supabase Edge Function: bq-actuals
// Supplies live "actuals" data for the BPOS tracker (bpos-tracking.html).
//
// Data source: BigQuery `api-data-pull-492404.pgo_shared` (read-only
// dataset shared with Collin's service account — the old buildium_data
// views are not visible to this key, so everything is derived from
// financial_snapshots / rent_roll).
//
// Deploy: npx supabase functions deploy bq-actuals --no-verify-jwt
// (the tracker sends ONLY `Authorization: Bearer <publishable key>` —
//  no apikey header — so platform JWT verification must stay off).
//
// Request types (tracker contract — do not rename output columns):
//   { type:'portfolio_summary', year, month } → per-property P&L
//   { type:'portfolio_occupancy' }            → per-property occupancy
//   { type:'property_units', property }       → unit list for one property
//   { type:'buildium_properties' }            → property picker list
// Response: { rows, count } | 400 { error }.
// ════════════════════════════════════════════════════════════════════

import {
  corsHeaders,
  getAccessToken,
  getServiceAccount,
  jsonResponse,
  runQuery,
  T,
} from "../_shared/bigquery.ts";
import { applyScope, resolveCallerScope, type Scope } from "../_shared/scope.ts";

const LATEST_RR_MONTH = `(SELECT MAX(snapshot_month) FROM ${T}.rent_roll\`)`;

// FloorPlan label: bedrooms is a PascalCase STRING ('TwoBed'), NOT a number.
// The old CONCAT(bedrooms,'BR') pattern would render "TwoBedBR" — map instead.
const FLOOR_PLAN_CASE = `
  CASE bedrooms
    WHEN 'Studio'   THEN 'Studio'
    WHEN 'OneBed'   THEN '1BR'
    WHEN 'TwoBed'   THEN '2BR'
    WHEN 'ThreeBed' THEN '3BR'
    WHEN 'FourBed'  THEN '4BR'
    WHEN 'FiveBed'  THEN '5BR'
    WHEN 'SixBed'   THEN '6BR'
    ELSE '—'
  END`;

// CAPEX classification within non_operating_expense: everything that is NOT
// mortgage / interest / AMF / parent-co / MIP / legal (matches bq-dashboard's
// income_statement_snapshot definition so both modules agree on CAPEX).
const NON_CAPEX_NONOP = `(
  LOWER(account_name) LIKE '%mortgage%'
  OR LOWER(account_name) LIKE '%interest%'
  OR account_name IN ('Asset Management Fee','Parent Company Expenses',
                      'MIP Insurance','Legal and Consulting Fees')
)`;

// 1. portfolio_summary — per-property P&L for STRICTLY the requested month.
//    Returns [] when that month is absent: the tracker has its own
//    prior-month fallback (bpos-tracking.html), and its toast/attribution
//    labels rows with the requested month — a silent server-side MAX-month
//    substitution would mislabel data and apply stale numbers if the
//    pipeline ever stalls (QA FF-3).
function sqlPortfolioSummary(year: number, month: number): string {
  // `requested` is built from validated integers (handler enforces
  // year 2000-2100, month 1-12) — safe to inline.
  const requested = `${year}-${String(month).padStart(2, "0")}`;
  return `
    SELECT
      ANY_VALUE(fs.property_name)                        AS PropertyName,
      CAST(fs.property_id AS STRING)                     AS BuildiumPropertyId,
      fs.snapshot_month                                  AS Date,
      ROUND(SUM(IF(fs.t12_section = 'income', fs.total_amount, 0)), 2)  AS TotalIncome,
      ROUND(SUM(IF(fs.t12_section = 'expense', fs.total_amount, 0)), 2) AS TotalExpense,
      ROUND(SUM(IF(fs.t12_section = 'income', fs.total_amount, 0))
            - SUM(IF(fs.t12_section = 'expense', fs.total_amount, 0)), 2) AS NetIncome,
      ROUND(SUM(IF(fs.t12_section = 'income'
                   AND fs.account_name = 'Rent Income', fs.total_amount, 0)), 2) AS RentIncome,
      ROUND(SUM(IF(fs.t12_section = 'non_operating_expense'
                   AND NOT ${NON_CAPEX_NONOP.replaceAll("account_name", "fs.account_name")},
                   fs.total_amount, 0)), 2) AS CAPEX,
      ROUND(SUM(IF(fs.t12_section = 'non_operating_expense', fs.total_amount, 0)), 2) AS TotalNonOperating
    FROM ${T}.financial_snapshots\` fs
    WHERE fs.snapshot_month = '${requested}'
    GROUP BY fs.property_id, fs.snapshot_month
    ORDER BY PropertyName
  `;
}

// 2. portfolio_occupancy — latest rent_roll month, per property.
//    Carries BuildiumPropertyId (like portfolio_summary) so the tracker's
//    ID-first matcher works without the name-backfill cache — names drift
//    between pgo_shared views (e.g. Buildium 175401 is "AksarbenLIV - PGO"
//    in financial_snapshots but "Liv on 68th - PGO" in rent_roll), and
//    name-only rows matched 0/38 properties on a cold start (DV-005 a+c).
function sqlPortfolioOccupancy(): string {
  return `
    SELECT
      ANY_VALUE(property_name)                                       AS PropertyName,
      CAST(property_id AS STRING)                                    AS BuildiumPropertyId,
      COUNT(*)                                                       AS TotalUnits,
      COUNTIF(is_physically_occupied)                                AS Occupied,
      COUNTIF(is_truly_vacant)                                       AS Vacant,
      0                                                              AS MakeReady,
      COUNTIF(is_truly_vacant AND NOT is_preleased)                  AS Available,
      COUNTIF(is_preleased)                                          AS Preleased,
      ROUND(SAFE_DIVIDE(COUNTIF(is_physically_occupied), COUNT(*)) * 100, 2) AS OccupancyPct,
      COUNTIF(is_physically_occupied
        AND DATE_DIFF(SAFE.PARSE_DATE('%Y-%m-%d', active_lease_to), CURRENT_DATE(), DAY)
            BETWEEN 0 AND 30)                                        AS LeasesExpiring30d,
      COUNTIF(is_physically_occupied
        AND DATE_DIFF(SAFE.PARSE_DATE('%Y-%m-%d', active_lease_to), CURRENT_DATE(), DAY)
            BETWEEN 0 AND 60)                                        AS LeasesExpiring60d
    FROM ${T}.rent_roll\`
    WHERE snapshot_month = ${LATEST_RR_MONTH}
    GROUP BY property_id
    ORDER BY PropertyName
  `;
}

// 3. property_units — flat unit list for one property (LIKE on name so the
//    tracker's short names match pgo_shared's suffixed names).
function sqlPropertyUnits(propertySearch: string): string {
  // BigQuery string literals use BACKSLASH escaping — the SQL-standard ''
  // doubling is a syntax error ("concatenated string literals"), which is
  // why the old deployment 400'd on "Patrick's Place".
  const escaped = propertySearch.replace(/\\/g, "\\\\").replace(/'/g, "\\'").slice(0, 200);
  // Live-sync months carry no bedrooms data in rent_roll — backfill each
  // unit's config from its most recent month that has one (matches
  // bq-dashboard's unit_config approach).
  return `
    WITH unit_config AS (
      SELECT unit_id, bedrooms FROM (
        SELECT unit_id, bedrooms,
          ROW_NUMBER() OVER (PARTITION BY unit_id ORDER BY snapshot_month DESC) AS rn
        FROM ${T}.rent_roll\`
        WHERE bedrooms IS NOT NULL AND bedrooms != ''
      ) WHERE rn = 1
    )
    SELECT
      r.property_name                                     AS PropertyName,
      CAST(r.unit_number AS STRING)                       AS UnitNumber,
      ${FLOOR_PLAN_CASE.replaceAll("bedrooms", "COALESCE(NULLIF(r.bedrooms, ''), c.bedrooms)")} AS FloorPlan,
      CASE
        WHEN r.is_physically_occupied THEN 'Occupied'
        WHEN r.is_preleased           THEN 'Preleased'
        ELSE 'Vacant'
      END                                                 AS Status,
      CASE
        WHEN r.is_physically_occupied THEN 0
        WHEN SAFE.PARSE_DATE('%Y-%m-%d', r.active_lease_to) < CURRENT_DATE()
          THEN DATE_DIFF(CURRENT_DATE(), SAFE.PARSE_DATE('%Y-%m-%d', r.active_lease_to), DAY)
        ELSE 0
      END                                                 AS DaysVacant,
      CAST(NULL AS STRING)                                AS TurnStatus,
      r.market_rent                                       AS MarketRent,
      CAST(NULL AS FLOAT64)                               AS AgroMeterRent,
      IF(r.is_physically_occupied, r.active_lease_to, NULL) AS LeaseEndDate,
      IF(r.is_physically_occupied, r.active_rent_amount,
         IF(r.is_preleased, r.future_rent_amount, NULL))  AS SignedRent
    FROM ${T}.rent_roll\` r
    LEFT JOIN unit_config c USING (unit_id)
    WHERE r.snapshot_month = ${LATEST_RR_MONTH}
      AND LOWER(r.property_name) LIKE LOWER('%${escaped}%')
    ORDER BY Status, UnitNumber
  `;
}

// 4. buildium_properties — property picker list (id as STRING).
function sqlBuildiumProperties(): string {
  return `
    SELECT
      CAST(property_id AS STRING)  AS id,
      ANY_VALUE(property_name)     AS name,
      ANY_VALUE(property_name)     AS legal_name,
      COUNT(DISTINCT unit_id)      AS units,
      TRUE                         AS is_active
    FROM ${T}.rent_roll\`
    WHERE snapshot_month = ${LATEST_RR_MONTH}
    GROUP BY property_id
    ORDER BY name
  `;
}

/* ── Handler ───────────────────────────────────────────── */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const type = String(body?.type || "");

    // Per-user portfolio scoping (server-side) — see _shared/scope.ts.
    // Resolved before the BigQuery job so a locked-out caller costs nothing.
    const scope: Scope = await resolveCallerScope(req);
    if (scope.mode === "none") {
      return new Response(JSON.stringify({ rows: [], count: 0 }), {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    let sql: string;

    if (type === "portfolio_summary") {
      const year = parseInt(body.year, 10);
      const month = parseInt(body.month, 10);
      if (!Number.isInteger(year) || year < 2000 || year > 2100) {
        throw new Error("Invalid or missing 'year' (expected integer 2000-2100)");
      }
      if (!Number.isInteger(month) || month < 1 || month > 12) {
        throw new Error("Invalid or missing 'month' (expected integer 1-12)");
      }
      sql = sqlPortfolioSummary(year, month);
    } else if (type === "portfolio_occupancy") {
      sql = sqlPortfolioOccupancy();
    } else if (type === "property_units") {
      const property = String(body.property || "").trim();
      if (!property) throw new Error("Missing 'property' param");
      sql = sqlPropertyUnits(property);
    } else if (type === "buildium_properties") {
      sql = sqlBuildiumProperties();
    } else {
      // Includes the legacy dead 'actuals' type — 400 parity with the old fn;
      // the tracker tolerates it.
      throw new Error(
        `Unknown query type: '${type}'. ` +
          `Valid types: portfolio_summary, portfolio_occupancy, property_units, buildium_properties`,
      );
    }

    const token = await getAccessToken(getServiceAccount());
    const rows = applyScope(await runQuery(token, sql), scope);

    return new Response(JSON.stringify({ rows, count: rows.length }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (e) {
    return jsonResponse({ error: (e as Error).message || String(e) }, 400);
  }
});
