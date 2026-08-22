// ════════════════════════════════════════════════════════════════════
// Supabase Edge Function: bq-dashboard
// Serves bpos-dashboard.html + index.html (property_groups).
//
// Data source: BigQuery `api-data-pull-492404.pgo_shared` (the read-only
// dataset shared with Collin's service account). The old buildium_data /
// propup_data views are NOT visible to this key, so every query type is
// derived from the pgo_shared views. Known gaps:
//   - turns          → propup_data not shared → {rows:[]} (dashboard shows
//                      a truthful "Unit Turns" data-warning banner)
//   - group_summary  → no pre-aggregated group view → {rows:[]} (dashboard
//                      falls back to client-side rollup from property rows)
//   - property_groups→ served from public.property_groups in THIS project's
//                      Postgres (editable seed; see migration 014)
//
// Request contract (unchanged from the old deployment):
//   Single: { type, ...params }            → { rows, count } | 400 { error }
//   Batch:  { batch: [{type,...}, ...] }   → { results: { <type>: {rows}|{error} } }
//   Cache:  { action:'cache_type', type }  → { monthsCached, rowsCached }
//           (requires a superadmin user JWT; writes public.dashboard_historical_cache
//            with the service role)
//   Cacheable types accept months:["YYYY-MM",...] to filter to a live window.
//
// Deploy: npx supabase functions deploy bq-dashboard --no-verify-jwt
// ════════════════════════════════════════════════════════════════════

import {
  corsHeaders,
  getAccessToken,
  getServiceAccount,
  jsonResponse,
  monthsFilterSql,
  runQuery,
  T,
} from "../_shared/bigquery.ts";
import { applyScope, resolveCallerScope, type Scope } from "../_shared/scope.ts";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

/* ── Reusable SQL fragments ────────────────────────────── */
const LATEST_RR_MONTH = `(SELECT MAX(snapshot_month) FROM ${T}.rent_roll\`)`;
const LEASE_END_DATE = `SAFE.PARSE_DATE('%Y-%m-%d', active_lease_to)`;

// Live-sync months (2026-06+) carry NO bedrooms/bathrooms in rent_roll —
// only backfilled months do (probe 2026-07-29: latest two months have 0 of
// 2,493 units with bedroom data, but history covers 2,482). This CTE gives
// each unit its most recent known config so latest-month queries can render
// real unit types instead of "Unknown".
const UNIT_CONFIG_CTE = `
  unit_config AS (
    SELECT unit_id, bedrooms, bathrooms FROM (
      SELECT unit_id, bedrooms, bathrooms,
        ROW_NUMBER() OVER (PARTITION BY unit_id ORDER BY snapshot_month DESC) AS rn
      FROM ${T}.rent_roll\`
      WHERE bedrooms IS NOT NULL AND bedrooms != ''
    ) WHERE rn = 1
  )`;

// Friendly bedroom label (bedrooms is a PascalCase STRING like 'TwoBed';
// '' on 4,986 rows and NULL on 94 — handled explicitly).
const UNIT_TYPE_CASE = `
  CASE bedrooms
    WHEN 'Studio'   THEN 'Studio'
    WHEN 'OneBed'   THEN '1BR'
    WHEN 'TwoBed'   THEN '2BR'
    WHEN 'ThreeBed' THEN '3BR'
    WHEN 'FourBed'  THEN '4BR'
    WHEN 'FiveBed'  THEN '5BR'
    WHEN 'SixBed'   THEN '6BR'
    ELSE 'Unknown'
  END`;

// Utility EXPENSE account matcher (ported from the old deployment, plus the
// exact-'gas' fix: LIKE '%gas %' missed the account named exactly "Gas").
const UTILITY_EXPENSE_MATCH = `(
  LOWER(account_name) LIKE '%utilit%' OR LOWER(account_name) LIKE '%electric%'
  OR LOWER(account_name) LIKE '%gas %' OR LOWER(account_name) = 'gas'
  OR LOWER(account_name) LIKE '%water%' OR LOWER(account_name) LIKE '%sewer%'
  OR LOWER(account_name) LIKE '%trash%'
)`;
const UTILITY_INCOME_MATCH = `(
  LOWER(account_name) LIKE '%utility%' OR LOWER(account_name) LIKE '%rubs%'
)`;

// Recurring-income account matcher for the economic-occupancy derivation:
// rent + recurring rents/fees that mirror recurring_charges_schedule lines.
const RECURRING_INCOME_MATCH = `(
  account_name IN ('Rent Income','Pet Rent','Carport Income','Parking Income',
                   'Month-to-Month Premium','Common Area Fee',
                   "Resident's Benefit Package",'Solar Equipment Fee')
  OR LOWER(account_name) LIKE '%rental income%'
  OR (LOWER(account_name) LIKE '%fee%' AND (
        LOWER(account_name) LIKE '%water%' OR LOWER(account_name) LIKE '%gas%'
        OR LOWER(account_name) LIKE '%trash%' OR LOWER(account_name) LIKE '%electric%'
        OR LOWER(account_name) LIKE '%internet%' OR LOWER(account_name) LIKE '%cable%'
        OR LOWER(account_name) LIKE '%utility%'))
)`;
const PASS_THROUGH_INCOME_MATCH = `(
  LOWER(account_name) LIKE '%utility%' OR LOWER(account_name) LIKE '%chargeback%'
  OR (LOWER(account_name) LIKE '%fee%' AND (
        LOWER(account_name) LIKE '%water%' OR LOWER(account_name) LIKE '%gas%'
        OR LOWER(account_name) LIKE '%trash%' OR LOWER(account_name) LIKE '%electric%'
        OR LOWER(account_name) LIKE '%internet%' OR LOWER(account_name) LIKE '%cable%'))
)`;

// CAPEX classification within non_operating_expense (income_statement_snapshot,
// portfolio_summary): everything that is NOT mortgage / AMF / parent-co /
// interest / MIP / legal.
const NON_CAPEX_NONOP = `(
  LOWER(account_name) LIKE '%mortgage%'
  OR LOWER(account_name) LIKE '%interest%'
  OR account_name IN ('Asset Management Fee','Parent Company Expenses',
                      'MIP Insurance','Legal and Consulting Fees')
)`;

/* ── Query builders ────────────────────────────────────── */
interface QueryParams {
  months?: unknown;
  unit_id?: unknown;
}

type SqlBuilder = (p: QueryParams) => string;

const QUERIES: Record<string, SqlBuilder> = {
  financial_summary: (p) => `
    SELECT property_id, property_name, snapshot_month,
           account_name, t12_section, sub_type,
           total_amount, transaction_count
    FROM ${T}.financial_snapshots\`
    WHERE 1=1 ${monthsFilterSql(p.months)}
    ORDER BY property_name, snapshot_month, t12_section, account_name
  `,

  noi_summary: (p) => `
    WITH unit_counts AS (
      SELECT property_id, COUNT(DISTINCT unit_id) AS units
      FROM ${T}.rent_roll\`
      WHERE snapshot_month = ${LATEST_RR_MONTH}
      GROUP BY property_id
    ),
    agg AS (
      SELECT
        property_id,
        ANY_VALUE(property_name) AS property_name,
        snapshot_month AS month,
        SUM(IF(t12_section = 'income', total_amount, 0))  AS total_income,
        SUM(IF(t12_section = 'expense', total_amount, 0)) AS total_expenses,
        SUM(IF(t12_section = 'non_operating_income', total_amount, 0))
          - SUM(IF(t12_section = 'non_operating_expense', total_amount, 0)) AS non_operating
      FROM ${T}.financial_snapshots\`
      WHERE 1=1 ${monthsFilterSql(p.months)}
      GROUP BY property_id, snapshot_month
    )
    SELECT
      a.property_id, a.property_name,
      COALESCE(u.units, 0) AS units,
      a.month,
      ROUND(a.total_income, 2)  AS total_income,
      ROUND(a.total_expenses, 2) AS total_expenses,
      ROUND(a.total_income - a.total_expenses, 2) AS noi,
      ROUND(a.non_operating, 2) AS non_operating,
      ROUND(a.total_income - a.total_expenses + a.non_operating, 2) AS net_income,
      ROUND(SAFE_DIVIDE(a.total_expenses, NULLIF(a.total_income, 0)), 4) AS expense_ratio
    FROM agg a
    LEFT JOIN unit_counts u USING (property_id)
    ORDER BY a.property_name, a.month DESC
  `,

  occupancy_summary: () => `
    SELECT
      property_id,
      ANY_VALUE(property_name) AS property_name,
      COUNT(*)                          AS total_units,
      COUNTIF(is_physically_occupied)   AS occupied_units,
      COUNTIF(is_truly_vacant)          AS vacant_units,
      COUNTIF(is_preleased)             AS preleased_units,
      ROUND(SAFE_DIVIDE(COUNTIF(is_physically_occupied), COUNT(*)) * 100, 2) AS physical_occupancy
    FROM ${T}.rent_roll\`
    WHERE snapshot_month = ${LATEST_RR_MONTH}
    GROUP BY property_id
    ORDER BY property_name
  `,

  occupancy_snapshot_summary: (p) => `
    SELECT
      property_id,
      ANY_VALUE(property_name) AS property_name,
      snapshot_month,
      COUNT(*)                        AS total_units,
      COUNTIF(is_physically_occupied) AS occupied_units,
      COUNTIF(is_truly_vacant)        AS vacant_units,
      COUNTIF(is_preleased)           AS preleased_units,
      ROUND(SAFE_DIVIDE(COUNTIF(is_physically_occupied), COUNT(*)) * 100, 2) AS physical_occupancy_pct,
      ROUND(SAFE_DIVIDE(COUNTIF(is_physically_occupied OR is_preleased), COUNT(*)) * 100, 2) AS preleased_occupancy_pct
    FROM ${T}.rent_roll\`
    WHERE 1=1 ${monthsFilterSql(p.months)}
    GROUP BY property_id, snapshot_month
    ORDER BY property_name, snapshot_month
  `,

  rent_roll: () => `
    WITH ${UNIT_CONFIG_CTE}
    SELECT
      r.property_id, r.property_name, r.unit_id, r.unit_number, r.building_name,
      COALESCE(NULLIF(r.bedrooms, ''), c.bedrooms)   AS bedrooms,
      COALESCE(NULLIF(r.bathrooms, ''), c.bathrooms) AS bathrooms,
      r.unit_size_sqft, r.market_rent,
      r.active_lease_id       AS lease_id,
      r.active_lease_type     AS lease_type,
      r.active_rent_amount    AS lease_rent,
      r.active_tenant_names   AS tenant_names,
      r.active_lease_from     AS lease_from_date,
      r.active_lease_to       AS lease_to_date,
      DATE_DIFF(${LEASE_END_DATE}, CURRENT_DATE(), DAY) AS days_until_expiry,
      'Current' AS status,
      ${UNIT_TYPE_CASE.replaceAll("bedrooms", "COALESCE(NULLIF(r.bedrooms, ''), c.bedrooms)")} AS unit_type
    FROM ${T}.rent_roll\` r
    LEFT JOIN unit_config c USING (unit_id)
    WHERE r.snapshot_month = ${LATEST_RR_MONTH}
      AND r.is_physically_occupied
    ORDER BY r.property_name, r.unit_number
  `,

  vacancy: () => `
    WITH ${UNIT_CONFIG_CTE}
    SELECT
      r.property_id, r.property_name, r.unit_id, r.unit_number, r.building_name,
      COALESCE(NULLIF(r.bedrooms, ''), c.bedrooms)   AS bedrooms,
      COALESCE(NULLIF(r.bathrooms, ''), c.bathrooms) AS bathrooms,
      r.unit_size_sqft, r.market_rent, r.is_preleased,
      ${UNIT_TYPE_CASE.replaceAll("bedrooms", "COALESCE(NULLIF(r.bedrooms, ''), c.bedrooms)")} AS unit_type,
      -- days_vacant proxy: days since the last lease ended. NULL when the
      -- unit has no lease history in the snapshot (honestly unknowable here).
      CASE WHEN ${LEASE_END_DATE} < CURRENT_DATE()
           THEN DATE_DIFF(CURRENT_DATE(), ${LEASE_END_DATE}, DAY)
      END AS days_vacant
    FROM ${T}.rent_roll\` r
    LEFT JOIN unit_config c USING (unit_id)
    WHERE r.snapshot_month = ${LATEST_RR_MONTH}
      AND r.is_truly_vacant
    ORDER BY r.property_name, days_vacant DESC
  `,

  lease_expirations: () => `
    WITH r AS (
      SELECT *,
        DATE_DIFF(${LEASE_END_DATE}, CURRENT_DATE(), DAY) AS d
      FROM ${T}.rent_roll\`
      WHERE snapshot_month = ${LATEST_RR_MONTH}
        AND is_physically_occupied
        AND active_lease_to IS NOT NULL AND active_lease_to != ''
    )
    SELECT
      property_id, property_name, unit_id, unit_number,
      active_rent_amount  AS rent_amount,
      active_tenant_names AS tenant_names,
      active_lease_to     AS lease_to_date,
      d                   AS days_until_expiry,
      CASE
        WHEN d < 0   THEN 'EXPIRED'
        WHEN d <= 30 THEN 'EXPIRING_30'
        WHEN d <= 60 THEN 'EXPIRING_60'
        ELSE 'EXPIRING_90'
      END AS expiry_bucket
    FROM r
    WHERE d IS NOT NULL AND d <= 90
    ORDER BY d ASC
  `,

  properties: () => `
    SELECT
      property_id,
      ANY_VALUE(property_name) AS t12_name,
      ANY_VALUE(property_name) AS api_name,
      COUNT(DISTINCT unit_id)  AS units,
      TRUE AS is_active
    FROM ${T}.rent_roll\`
    WHERE snapshot_month = ${LATEST_RR_MONTH}
    GROUP BY property_id
    ORDER BY t12_name
  `,

  // Economic occupancy — DERIVED accrual proxy (pgo_shared has no payments
  // data; gl_transactions is capex-only). Numerator = recurring income
  // posted in financial_snapshots; denominator = recurring_charges_schedule
  // monthly_equivalent (only exists for 2026-06+), falling back to occupied
  // units' active rent from rent_roll for earlier months.
  // Subject to the D2 truthfulness gate — if the derived pct pins ~100%,
  // this type ships {rows:[]} instead (see EMPTY_TYPES).
  economic_occupancy: (p) => `
    WITH occ AS (
      SELECT
        property_id,
        ANY_VALUE(property_name) AS property_name,
        snapshot_month,
        COUNT(*)                        AS total_units,
        COUNTIF(is_physically_occupied) AS occupied_units,
        COUNTIF(is_preleased)           AS preleased_units,
        COUNTIF(is_truly_vacant)        AS vacant_units,
        ROUND(SAFE_DIVIDE(COUNTIF(is_physically_occupied), COUNT(*)) * 100, 1) AS physical_occupancy_pct,
        SUM(IF(is_physically_occupied, COALESCE(active_rent_amount, 0), 0))    AS rr_charge_potential
      FROM ${T}.rent_roll\`
      WHERE 1=1 ${monthsFilterSql(p.months)}
      GROUP BY property_id, snapshot_month
    ),
    rcs AS (
      SELECT property_id, FORMAT_DATE('%Y-%m', snapshot_month) AS snapshot_month,
             SUM(monthly_equivalent) AS charge_potential
      FROM ${T}.recurring_charges_schedule\`
      WHERE NOT is_expired
      GROUP BY 1, 2
    ),
    fin AS (
      SELECT property_id, snapshot_month,
        SUM(IF(t12_section = 'income', total_amount, 0)) AS total_collected,
        SUM(IF(t12_section = 'income' AND ${RECURRING_INCOME_MATCH}, total_amount, 0)) AS recurring_collected,
        SUM(IF(t12_section = 'income' AND ${PASS_THROUGH_INCOME_MATCH}, total_amount, 0)) AS pass_through_collected
      FROM ${T}.financial_snapshots\`
      GROUP BY 1, 2
    )
    SELECT
      o.property_id, o.property_name, o.snapshot_month,
      o.total_units, o.occupied_units, o.preleased_units, o.vacant_units,
      o.physical_occupancy_pct,
      ROUND(SAFE_DIVIDE(COALESCE(f.recurring_collected, 0),
        NULLIF(COALESCE(r.charge_potential, o.rr_charge_potential), 0)) * 100, 1) AS economic_occupancy_pct,
      ROUND(SAFE_DIVIDE(COALESCE(f.recurring_collected, 0),
        NULLIF(COALESCE(r.charge_potential, o.rr_charge_potential), 0)) * 100
        - o.physical_occupancy_pct, 1) AS economic_vs_physical_variance,
      ROUND(COALESCE(f.total_collected, 0), 2)          AS total_collected,
      ROUND(COALESCE(f.recurring_collected, 0), 2)      AS recurring_collected,
      ROUND(COALESCE(f.total_collected, 0) - COALESCE(f.recurring_collected, 0), 2) AS non_recurring_collected,
      ROUND(COALESCE(f.pass_through_collected, 0), 2)   AS pass_through_collected,
      0 AS prepayment_received,
      ROUND(COALESCE(r.charge_potential, o.rr_charge_potential), 2) AS estimated_charge_potential
    FROM occ o
    LEFT JOIN rcs r USING (property_id, snapshot_month)
    LEFT JOIN fin f USING (property_id, snapshot_month)
    ORDER BY o.property_name, o.snapshot_month
  `,

  utility_summary: (p) => `
    SELECT
      property_id, property_name, snapshot_month,
      SUM(CASE WHEN LOWER(t12_section) = 'income' AND ${UTILITY_INCOME_MATCH}
          THEN total_amount ELSE 0 END) AS utility_income,
      SUM(CASE WHEN LOWER(t12_section) IN ('expense', 'operating_expense') AND ${UTILITY_EXPENSE_MATCH}
          THEN total_amount ELSE 0 END) AS utility_expense
    FROM ${T}.financial_snapshots\`
    WHERE 1=1 ${monthsFilterSql(p.months)}
    GROUP BY property_id, property_name, snapshot_month
    HAVING utility_income > 0 OR utility_expense > 0
    ORDER BY property_name, snapshot_month
  `,

  // NOTE: divergence from John's v_utility_reimbursement (which enumerated
  // 23 income + 11 expense GLs — that list is not visible in pgo_shared).
  // This uses the same LIKE matching as utility_summary and computes the pct.
  utility_reimbursement: (p) => `
    SELECT
      property_id, property_name, snapshot_month,
      SUM(CASE WHEN LOWER(t12_section) = 'income' AND ${UTILITY_INCOME_MATCH}
          THEN total_amount ELSE 0 END) AS utility_income,
      SUM(CASE WHEN LOWER(t12_section) IN ('expense', 'operating_expense') AND ${UTILITY_EXPENSE_MATCH}
          THEN total_amount ELSE 0 END) AS utility_expense,
      ROUND(SAFE_DIVIDE(
        SUM(CASE WHEN LOWER(t12_section) = 'income' AND ${UTILITY_INCOME_MATCH}
            THEN total_amount ELSE 0 END),
        NULLIF(SUM(CASE WHEN LOWER(t12_section) IN ('expense', 'operating_expense') AND ${UTILITY_EXPENSE_MATCH}
            THEN total_amount ELSE 0 END), 0)
      ) * 100, 1) AS utility_reimbursement_pct
    FROM ${T}.financial_snapshots\`
    WHERE 1=1 ${monthsFilterSql(p.months)}
    GROUP BY property_id, property_name, snapshot_month
    HAVING utility_income > 0 OR utility_expense > 0
    ORDER BY property_name, snapshot_month
  `,

  // is_locked: every month except the newest is treated as locked so the
  // dashboard only live-overrides rents for the current month
  // (coerceRentRollSnapshot merges live rent_roll into "unlocked" months).
  snapshot_metadata: () => `
    SELECT
      snapshot_month,
      CAST(snapshot_month != (SELECT MAX(snapshot_month) FROM ${T}.financial_snapshots\`) AS STRING) AS is_locked,
      MAX(pull_date) AS last_updated
    FROM ${T}.financial_snapshots\`
    GROUP BY snapshot_month
    ORDER BY snapshot_month DESC
  `,

  income_statement_snapshot: (p) => `
    WITH unit_counts AS (
      SELECT property_id, COUNT(DISTINCT unit_id) AS units
      FROM ${T}.rent_roll\`
      WHERE snapshot_month = ${LATEST_RR_MONTH}
      GROUP BY property_id
    ),
    agg AS (
      SELECT
        property_id,
        ANY_VALUE(property_name) AS property_name,
        snapshot_month,
        SUM(IF(t12_section = 'income', total_amount, 0))                AS total_income,
        SUM(IF(t12_section = 'expense', total_amount, 0))               AS total_expenses,
        SUM(IF(t12_section = 'non_operating_income', total_amount, 0))  AS non_operating_income,
        SUM(IF(t12_section = 'non_operating_expense', total_amount, 0)) AS total_non_operating_expense,
        SUM(IF(t12_section = 'non_operating_expense'
               AND LOWER(account_name) LIKE '%mortgage%', total_amount, 0)) AS mortgage_payment,
        SUM(IF(t12_section = 'non_operating_expense'
               AND account_name = 'Asset Management Fee', total_amount, 0)) AS asset_management_fee,
        SUM(IF(t12_section = 'non_operating_expense'
               AND account_name = 'Parent Company Expenses', total_amount, 0)) AS parent_company_expenses,
        SUM(IF(t12_section = 'non_operating_expense'
               AND NOT ${NON_CAPEX_NONOP}, total_amount, 0)) AS capital_improvements
      FROM ${T}.financial_snapshots\`
      WHERE 1=1 ${monthsFilterSql(p.months)}
      GROUP BY property_id, snapshot_month
    )
    SELECT
      a.property_id, a.property_name,
      a.snapshot_month, a.snapshot_month AS month,
      COALESCE(u.units, 0) AS units,
      ROUND(a.total_income, 2)                 AS total_income,
      ROUND(a.total_expenses, 2)               AS total_expenses,
      ROUND(a.total_income - a.total_expenses, 2) AS noi,
      ROUND(SAFE_DIVIDE(a.total_expenses, NULLIF(a.total_income, 0)) * 100, 1) AS expense_ratio_pct,
      ROUND(a.capital_improvements, 2)         AS capital_improvements,
      ROUND(a.mortgage_payment, 2)             AS mortgage_payment,
      ROUND(a.asset_management_fee, 2)         AS asset_management_fee,
      ROUND(a.parent_company_expenses, 2)      AS parent_company_expenses,
      ROUND(a.non_operating_income, 2)         AS non_operating_income,
      ROUND(a.total_non_operating_expense, 2)  AS total_non_operating_expense,
      ROUND(a.total_income - a.total_expenses
            + a.non_operating_income - a.total_non_operating_expense, 2) AS net_income
    FROM agg a
    LEFT JOIN unit_counts u USING (property_id)
    ORDER BY a.property_name, a.snapshot_month
  `,

  delinquency_snapshot_dates: () => `
    SELECT DISTINCT CAST(snapshot_date AS STRING) AS snapshot_date
    FROM ${T}.delinquency_snapshots\`
    ORDER BY snapshot_date DESC
  `,

  // eviction_carry_over: balances older than 30 days (carried past the
  // current billing month). pgo_shared has no explicit carry-over column;
  // this mirrors how the frontend reconstructs it for backfilled dates
  // (31-60 + 61-90 [+ 90+ on live dates]).
  // prepaid_balance: no prepaid column in delinquency_snapshots → 0.
  delinquency_property_rollup: () => `
    WITH dim AS (
      SELECT
        property_id,
        ANY_VALUE(property_name) AS property_name,
        SUM(IF(is_physically_occupied, COALESCE(active_rent_amount, 0), 0)) AS expected_rent
      FROM ${T}.rent_roll\`
      WHERE snapshot_month = ${LATEST_RR_MONTH}
      GROUP BY property_id
    ),
    agg AS (
      SELECT
        CAST(snapshot_date AS STRING) AS snapshot_date,
        property_id,
        SUM(balance_0_to_30_days)  AS balance_0_30,
        SUM(balance_31_to_60_days) AS balance_31_60,
        SUM(balance_61_to_90_days) AS balance_61_90,
        SUM(balance_over_90_days)  AS balance_over_90,
        SUM(total_balance)         AS total_delinquency,
        COUNT(DISTINCT lease_id)   AS delinquent_leases
      FROM ${T}.delinquency_snapshots\`
      GROUP BY 1, 2
    )
    SELECT
      a.snapshot_date, a.property_id,
      d.property_name,
      COALESCE(d.expected_rent, 0) AS expected_rent,
      ROUND(a.total_delinquency, 2) AS total_delinquency,
      ROUND(a.balance_0_30, 2)      AS balance_0_30,
      ROUND(a.balance_31_60, 2)     AS balance_31_60,
      ROUND(a.balance_61_90, 2)     AS balance_61_90,
      ROUND(a.balance_over_90, 2)   AS balance_over_90,
      ROUND(a.balance_31_60 + a.balance_61_90 + a.balance_over_90, 2) AS eviction_carry_over,
      0 AS prepaid_balance,
      a.delinquent_leases
    FROM agg a
    LEFT JOIN dim d USING (property_id)
    ORDER BY a.snapshot_date DESC, a.property_id
  `,

  unit_turn_costs: () => `
    SELECT * FROM ${T}.v_unit_turn_costs\`
    ORDER BY snapshot_month, property_name, unit_number
  `,

  unit_turn_costs_by_category: () => `
    SELECT * FROM ${T}.v_unit_turn_costs_by_category\`
    ORDER BY snapshot_month, property_name, unit_number
  `,

  rent_roll_snapshot: (p) => `
    SELECT
      snapshot_month, property_id, property_name, unit_id, unit_number,
      building_name, bedrooms, bathrooms, unit_size_sqft, market_rent,
      active_rent_amount, future_rent_amount,
      is_physically_occupied, is_preleased, is_truly_vacant
    FROM ${T}.rent_roll\`
    WHERE 1=1 ${monthsFilterSql(p.months)}
    ORDER BY snapshot_month, property_name, unit_number
  `,

  capex_transactions_cash: (p) => {
    const unitId = parseInt(String(p.unit_id), 10);
    if (!Number.isInteger(unitId)) {
      throw new Error("capex_transactions_cash requires an integer unit_id");
    }
    return `
      SELECT * FROM ${T}.v_capex_transactions_cash\`
      WHERE unit_id = ${unitId}
      ORDER BY transaction_date DESC
    `;
  },

  test: () => `SELECT 1 AS ok, CURRENT_TIMESTAMP() AS server_time`,
};

// Types that intentionally return no rows (pgo_shared gaps — see header).
const EMPTY_TYPES = new Set(["turns", "group_summary"]);

// Types resolved from this project's Postgres instead of BigQuery.
const POSTGRES_TYPES = new Set(["property_groups"]);

// Month column per cacheable type (for {action:'cache_type'} grouping).
const MONTH_COLUMN: Record<string, string> = {
  financial_summary: "snapshot_month",
  noi_summary: "month",
  occupancy_snapshot_summary: "snapshot_month",
  economic_occupancy: "snapshot_month",
  utility_summary: "snapshot_month",
  utility_reimbursement: "snapshot_month",
  income_statement_snapshot: "snapshot_month",
  group_summary: "snapshot_month",
  rent_roll_snapshot: "snapshot_month",
};

/* ── Postgres-backed types ─────────────────────────────── */
// deno-lint-ignore no-explicit-any
async function fetchPropertyGroups(): Promise<any[]> {
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/property_groups?select=group_id,group_name,property_id,property_name&order=group_name.asc,property_name.asc`,
    {
      headers: {
        "apikey": SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
      },
    },
  );
  if (!res.ok) throw new Error(`property_groups read failed: ${res.status}`);
  return await res.json();
}

/* ── Per-type resolver (shared by single + batch paths) ── */
// deno-lint-ignore no-explicit-any
async function resolveType(
  type: string,
  params: QueryParams,
  getToken: () => Promise<string>,
  // deno-lint-ignore no-explicit-any
): Promise<any[]> {
  if (EMPTY_TYPES.has(type)) return [];
  if (POSTGRES_TYPES.has(type)) return await fetchPropertyGroups();
  const builder = QUERIES[type];
  if (!builder) {
    throw new Error(
      `Unknown query type: ${type}. Valid types: ` +
        [...Object.keys(QUERIES), ...EMPTY_TYPES, ...POSTGRES_TYPES].join(", "),
    );
  }
  const sql = builder(params);
  const token = await getToken();
  return await runQuery(token, sql);
}

/* ── cache_type: rebuild historical cache for one type ─── */
async function handleCacheType(req: Request, type: string): Promise<Response> {
  // 1. Verify the caller's JWT and superadmin role (service-role lookups).
  const authHeader = req.headers.get("Authorization") || "";
  const jwt = authHeader.replace(/^Bearer\s+/i, "");
  if (!jwt) return jsonResponse({ error: "Not authenticated" }, 401);

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { "apikey": SERVICE_ROLE_KEY, "Authorization": `Bearer ${jwt}` },
  });
  if (!userRes.ok) return jsonResponse({ error: "Invalid or expired token" }, 401);
  const user = await userRes.json();
  if (!user?.id) return jsonResponse({ error: "Invalid or expired token" }, 401);

  const profRes = await fetch(
    `${SUPABASE_URL}/rest/v1/profiles?id=eq.${user.id}&select=role`,
    {
      headers: {
        "apikey": SERVICE_ROLE_KEY,
        "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
      },
    },
  );
  const profiles = profRes.ok ? await profRes.json() : [];
  if (profiles[0]?.role !== "superadmin") {
    return jsonResponse({ error: "Superadmin access required" }, 403);
  }

  // 2. Validate the type is cacheable.
  const monthCol = MONTH_COLUMN[type];
  if (!monthCol) {
    return jsonResponse(
      { error: `Type '${type}' is not cacheable. Cacheable: ${Object.keys(MONTH_COLUMN).join(", ")}` },
      400,
    );
  }

  // 3. Run the full query and group rows by month.
  const rows = await resolveType(type, {}, tokenOnce());
  // deno-lint-ignore no-explicit-any
  const byMonth: Record<string, any[]> = {};
  for (const row of rows) {
    const raw = row[monthCol];
    if (raw == null || raw === "") continue;
    const month = String(raw).slice(0, 7);
    (byMonth[month] ||= []).push(row);
  }

  // 4. Upsert one cache row per month (service role bypasses RLS).
  const cacheRows = Object.entries(byMonth).map(([month, payload]) => ({
    query_type: type,
    snapshot_month: month,
    payload,
    row_count: payload.length,
    cached_at: new Date().toISOString(),
    cached_by: user.id,
  }));

  if (cacheRows.length) {
    const upsertRes = await fetch(
      `${SUPABASE_URL}/rest/v1/dashboard_historical_cache?on_conflict=query_type,snapshot_month`,
      {
        method: "POST",
        headers: {
          "apikey": SERVICE_ROLE_KEY,
          "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
          "Content-Type": "application/json",
          "Prefer": "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify(cacheRows),
      },
    );
    if (!upsertRes.ok) {
      const txt = await upsertRes.text();
      throw new Error(`Cache upsert failed ${upsertRes.status}: ${txt}`);
    }
  }

  return jsonResponse({
    monthsCached: cacheRows.length,
    rowsCached: rows.length,
  });
}

/** Lazily fetch ONE Google OAuth token, shared across all queries in a request. */
function tokenOnce(): () => Promise<string> {
  let tokenPromise: Promise<string> | null = null;
  return () => {
    if (!tokenPromise) tokenPromise = getAccessToken(getServiceAccount());
    return tokenPromise;
  };
}

/* ── Handler ───────────────────────────────────────────── */
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const body = await req.json().catch(() => ({}));

    // ── Cache admin ──
    if (body.action === "cache_type") {
      return await handleCacheType(req, String(body.type || ""));
    }

    const getToken = tokenOnce();

    // Per-user portfolio scoping (server-side). Resolved ONCE per request
    // from the caller's JWT; `none` short-circuits before any BigQuery job
    // so a locked-out user costs nothing and receives nothing.
    const scope: Scope = await resolveCallerScope(req);

    // ── Batch: one token, queries in parallel, per-type error isolation ──
    if (Array.isArray(body.batch)) {
      // Cap the fan-out (EC-1): each entry is a concurrent BigQuery job on
      // John's project and this endpoint is publicly callable with the
      // publishable key. The dashboard sends 20; 25 leaves headroom.
      const MAX_BATCH = 25;
      if (body.batch.length > MAX_BATCH) {
        return jsonResponse(
          { error: `Batch too large: ${body.batch.length} entries (max ${MAX_BATCH})` },
          400,
        );
      }

      // Dedupe repeated types (EC-2): results are keyed by type, so
      // duplicates would race and silently drop all but one — keep the
      // first occurrence and skip the rest.
      const seen = new Set<string>();
      const items = (body.batch as (QueryParams & { type?: string })[]).filter((item) => {
        const t = String(item?.type || "");
        if (!t || seen.has(t)) return false;
        seen.add(t);
        return true;
      });

      // deno-lint-ignore no-explicit-any
      const results: Record<string, any> = {};
      await Promise.all(
        items.map(async (item) => {
          const t = String(item?.type || "");
          try {
            if (scope.mode === "none" && t !== "test") {
              results[t] = { rows: [] };
              return;
            }
            const rows = await resolveType(t, item, getToken);
            results[t] = { rows: applyScope(rows, scope) };
          } catch (e) {
            results[t] = { error: (e as Error).message };
          }
        }),
      );
      return jsonResponse({ results });
    }

    // ── Single type ──
    const type = String(body.type || "");
    if (scope.mode === "none" && type !== "test") {
      return jsonResponse({ rows: [], count: 0 });
    }
    const rows = applyScope(await resolveType(type, body, getToken), scope);
    return jsonResponse({ rows, count: rows.length });
  } catch (e) {
    return jsonResponse({ error: (e as Error).message }, 400);
  }
});
