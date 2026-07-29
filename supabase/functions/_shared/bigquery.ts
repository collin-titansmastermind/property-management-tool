// ════════════════════════════════════════════════════════════════════
// Shared BigQuery helpers for BPOS edge functions (bq-dashboard, bq-actuals).
//
// Data source: BigQuery project `api-data-pull-492404`, dataset `pgo_shared`
// (the read-only dataset John granted Collin's service account — the older
// `buildium_data` views are NOT visible to this key).
//
// Secret: GOOGLE_SERVICE_ACCOUNT_DASHBOARD — the service-account JSON key.
// ════════════════════════════════════════════════════════════════════

export const BQ_PROJECT_ID = "api-data-pull-492404";
export const BQ_DATASET = "pgo_shared";

/** Backtick-quoted `project.dataset` prefix for SQL: `${T}.view_name\`` */
export const T = `\`${BQ_PROJECT_ID}.${BQ_DATASET}`;

export const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
};

/* ── Base64url helpers ─────────────────────────────────── */
function b64url(data: Uint8Array): string {
  let bin = "";
  for (let i = 0; i < data.length; i++) bin += String.fromCharCode(data[i]);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlStr(str: string): string {
  return b64url(new TextEncoder().encode(str));
}
function pemToArrayBuffer(pem: string): ArrayBuffer {
  const b64 = pem
    .replace(/-----BEGIN PRIVATE KEY-----/, "")
    .replace(/-----END PRIVATE KEY-----/, "")
    .replace(/\s/g, "");
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

interface ServiceAccount {
  client_email: string;
  private_key: string;
}

/** Read + parse the service-account secret; throws with a clear message. */
export function getServiceAccount(): ServiceAccount {
  const saJson = Deno.env.get("GOOGLE_SERVICE_ACCOUNT_DASHBOARD");
  if (!saJson) throw new Error("GOOGLE_SERVICE_ACCOUNT_DASHBOARD secret not set");
  const sa = JSON.parse(saJson);
  if (!sa.client_email || !sa.private_key) {
    throw new Error("Invalid service account JSON");
  }
  return sa as ServiceAccount;
}

/* ── Google OAuth2 via Service Account JWT (RS256) ─────── */
export async function getAccessToken(sa: ServiceAccount): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  const header = b64urlStr(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64urlStr(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/bigquery.readonly",
    aud: "https://oauth2.googleapis.com/token",
    exp: now + 3600,
    iat: now,
  }));

  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );

  const sig = await crypto.subtle.sign(
    "RSASSA-PKCS1-v1_5",
    key,
    new TextEncoder().encode(`${header}.${claims}`),
  );

  const jwt = `${header}.${claims}.${b64url(new Uint8Array(sig))}`;

  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `grant_type=urn:ietf:params:oauth:grant-type:jwt-bearer&assertion=${jwt}`,
  });

  const data = await res.json();
  if (!data.access_token) throw new Error("Auth failed: " + JSON.stringify(data));
  return data.access_token as string;
}

/* ── BigQuery Query Runner (10k-row pagination) ────────── */
// deno-lint-ignore no-explicit-any
export async function runQuery(token: string, sql: string): Promise<any[]> {
  const res = await fetch(
    `https://bigquery.googleapis.com/bigquery/v2/projects/${BQ_PROJECT_ID}/queries`,
    {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        query: sql,
        useLegacySql: false,
        maxResults: 10000,
        timeoutMs: 120000,
      }),
    },
  );

  let data = await res.json();
  if (data.error) throw new Error(data.error.message);

  // jobComplete:false means the query outran timeoutMs — rows/schema are
  // ABSENT, not empty, so returning here would present partial/no data as
  // truth (QA FF-4). Poll getQueryResults on the job until it completes
  // (each poll long-polls up to 60s server-side) or give up loudly.
  const jobId: string | undefined = data.jobReference?.jobId;
  const location: string | undefined = data.jobReference?.location;
  const locParam = location ? `&location=${encodeURIComponent(location)}` : "";
  let polls = 0;
  while (data.jobComplete === false) {
    if (!jobId) throw new Error("BigQuery job incomplete and no jobId to poll");
    if (++polls > 8) {
      throw new Error(`BigQuery query did not complete after ${polls - 1} polls (job ${jobId})`);
    }
    const pollRes = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${BQ_PROJECT_ID}/queries/${jobId}?timeoutMs=60000&maxResults=10000${locParam}`,
      { headers: { "Authorization": `Bearer ${token}` } },
    );
    data = await pollRes.json();
    if (data.error) throw new Error(data.error.message);
  }

  const fields = (data.schema?.fields || []).map((f: { name: string }) => f.name);
  // deno-lint-ignore no-explicit-any
  const mapRows = (rows: any[]) =>
    rows.map((row) =>
      Object.fromEntries(fields.map((f: string, i: number) => [f, row.f[i].v]))
    );

  // deno-lint-ignore no-explicit-any
  let allRows: any[] = mapRows(data.rows || []);
  let pageToken: string | undefined = data.pageToken;

  while (pageToken) {
    const pageRes = await fetch(
      `https://bigquery.googleapis.com/bigquery/v2/projects/${BQ_PROJECT_ID}/queries/${jobId}?pageToken=${pageToken}&maxResults=10000${locParam}`,
      { headers: { "Authorization": `Bearer ${token}` } },
    );
    const pageData = await pageRes.json();
    if (pageData.error) throw new Error(pageData.error.message);
    allRows = allRows.concat(mapRows(pageData.rows || []));
    pageToken = pageData.pageToken;
  }

  return allRows;
}

/* ── Month-filter helper ───────────────────────────────── */
// Sanitizes a client-supplied months array ("YYYY-MM" strings) into a SQL
// fragment safe to inline: `AND snapshot_month IN ('2026-06','2026-07')`.
// Returns '' when months is absent/empty/invalid so queries stay unfiltered.
export function monthsFilterSql(
  months: unknown,
  column = "snapshot_month",
): string {
  if (!Array.isArray(months) || months.length === 0) return "";
  const clean = months
    .map((m) => String(m))
    .filter((m) => /^\d{4}-\d{2}$/.test(m));
  if (!clean.length) return "";
  const list = clean.map((m) => `'${m}'`).join(",");
  return ` AND ${column} IN (${list})`;
}

/** JSON response helper with CORS headers. */
export function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
