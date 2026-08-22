// ════════════════════════════════════════════════════════════════════
// Per-user portfolio scoping — server-side enforcement.
//
// Until this module existed, property access was filtered ONLY in the
// browser (bpos-dashboard.html / bpos-tracking.html read the profile out
// of sessionStorage). Every edge call authenticated with the shared
// publishable key, so the full portfolio crossed the wire to every user
// and devtools could reveal it. This resolves the CALLER from their JWT
// and filters rows before they leave the server.
//
// Fail CLOSED: anything unexpected — no token, an expired token, a
// missing profile, an unparseable access value — yields {mode:"none"},
// never full access. The browser-side helpers used to fail open (an
// empty allow-list was read as "all"); that inversion is the bug this
// module exists to prevent from ever recurring server-side.
// ════════════════════════════════════════════════════════════════════

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";

export type Scope =
  | { mode: "all" }
  | { mode: "none" }
  | { mode: "specific"; names: Set<string>; ids: Set<string> };

const svcHeaders = {
  "apikey": SERVICE_ROLE_KEY,
  "Authorization": `Bearer ${SERVICE_ROLE_KEY}`,
};

/** A publishable/anon key is NOT a user identity. Only 3-segment JWTs are. */
function isUserJwt(token: string): boolean {
  if (!token) return false;
  if (token.startsWith("sb_publishable_") || token.startsWith("sb_secret_")) return false;
  return token.split(".").length === 3;
}

/** Resolve group names → property ids via this project's Postgres seed table. */
async function idsForGroups(groups: string[]): Promise<string[]> {
  if (!groups.length) return [];
  const res = await fetch(
    `${SUPABASE_URL}/rest/v1/property_groups?select=group_name,property_id`,
    { headers: svcHeaders },
  );
  if (!res.ok) return [];
  const wanted = new Set(groups.map((g) => String(g).toLowerCase()));
  // deno-lint-ignore no-explicit-any
  return (await res.json() as any[])
    .filter((r) => wanted.has(String(r.group_name || "").toLowerCase()))
    .map((r) => String(r.property_id));
}

/**
 * Parse `profiles.properties`. Accepted shapes:
 *   "all"                                → everything
 *   "none"                               → nothing  (explicit lockout)
 *   ["Name A","Name B"]                  → those properties
 *   {properties:[...], groups:[...]}     → union of both
 * An explicitly EMPTY list/object means NONE, not all.
 */
async function parseAccess(raw: unknown): Promise<Scope> {
  let v = raw;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    if (s === "all" || s === '"all"') return { mode: "all" };
    if (s === "none" || s === '"none"') return { mode: "none" };
    try { v = JSON.parse(v as string); } catch { return { mode: "none" }; }
  }
  if (v === null || v === undefined) return { mode: "none" };
  if (v === "all") return { mode: "all" };
  if (v === "none") return { mode: "none" };

  let names: string[] = [];
  let groups: string[] = [];
  if (Array.isArray(v)) {
    names = v.map(String);
  } else if (typeof v === "object") {
    // deno-lint-ignore no-explicit-any
    const o = v as any;
    if (o.mode === "all") return { mode: "all" };
    if (o.mode === "none") return { mode: "none" };
    names = Array.isArray(o.properties) ? o.properties.map(String) : [];
    groups = Array.isArray(o.groups) ? o.groups.map(String) : [];
  } else {
    return { mode: "none" };
  }

  const ids = new Set(await idsForGroups(groups));
  const nameSet = new Set(names.map((n) => n.toLowerCase()));
  if (!ids.size && !nameSet.size) return { mode: "none" };
  return { mode: "specific", names: nameSet, ids };
}

/** Resolve the caller's scope from the request's Authorization header. */
export async function resolveCallerScope(req: Request): Promise<Scope> {
  const jwt = (req.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "").trim();
  if (!isUserJwt(jwt)) return { mode: "none" };

  const userRes = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
    headers: { "apikey": SERVICE_ROLE_KEY, "Authorization": `Bearer ${jwt}` },
  });
  if (!userRes.ok) return { mode: "none" };
  const user = await userRes.json().catch(() => null);
  if (!user?.id) return { mode: "none" };

  const profRes = await fetch(
    `${SUPABASE_URL}/rest/v1/profiles?id=eq.${user.id}&select=properties,status`,
    { headers: svcHeaders },
  );
  if (!profRes.ok) return { mode: "none" };
  const rows = await profRes.json().catch(() => []);
  const prof = Array.isArray(rows) ? rows[0] : null;
  // A disabled user keeps valid credentials — deny data, not just the UI.
  if (!prof || prof.status === "disabled") return { mode: "none" };
  return await parseAccess(prof.properties);
}

/** Row-shape-agnostic property identity for filtering. */
// bq-dashboard returns snake_case; bq-actuals returns PascalCase
// (PropertyName / BuildiumPropertyId) and buildium_properties returns
// id/name. Missing the PascalCase spellings meant a scoped caller silently
// got ZERO tracker rows instead of their own properties.
const ID_KEYS = [
  "property_id", "propertyId", "BuildiumPropertyId", "buildium_property_id", "id",
];
const NAME_KEYS = [
  "property_name", "propertyName", "PropertyName", "t12_name", "api_name", "name",
];

/**
 * Filter BigQuery rows to the caller's scope. Rows with NO property
 * dimension at all (portfolio-wide aggregates) are dropped for a scoped
 * caller — an unscopeable total would leak the full portfolio.
 */
// deno-lint-ignore no-explicit-any
export function applyScope(rows: any[], scope: Scope): any[] {
  if (scope.mode === "all") return rows;
  if (scope.mode === "none") return [];
  if (!Array.isArray(rows)) return [];
  return rows.filter((r) => {
    if (!r || typeof r !== "object") return false;
    for (const k of ID_KEYS) {
      const v = r[k];
      if (v !== undefined && v !== null && v !== "" && scope.ids.has(String(v))) return true;
    }
    for (const k of NAME_KEYS) {
      const v = r[k];
      if (typeof v === "string" && v !== "" && scope.names.has(v.toLowerCase())) return true;
    }
    return false;
  });
}
