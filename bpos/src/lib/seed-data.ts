/**
 * Seed data generators for BPOS dashboard.
 * All functions return deterministic-ish realistic fake data
 * suitable for development and demo purposes.
 */

// ── Types ──────────────────────────────────────────────────────────────────────

export interface Property {
  id: number;
  name: string;
  address: string;
  city: string;
  state: string;
  type: "multifamily" | "commercial" | "mixed-use";
  totalUnits: number;
  yearBuilt: number;
  acquisitionDate: string;
  acquisitionPrice: number;
  currentValue: number;
}

export interface FinancialSnapshot {
  id: number;
  propertyId: number;
  month: string; // "2024-01"
  grossRevenue: number;
  otherIncome: number;
  totalIncome: number;
  repairsMaintenance: number;
  propertyManagement: number;
  utilities: number;
  insurance: number;
  taxes: number;
  advertising: number;
  adminExpenses: number;
  totalExpenses: number;
  noi: number;
  debtService: number;
  cashFlow: number;
}

export interface OccupancySnapshot {
  id: number;
  propertyId: number;
  month: string;
  occupiedUnits: number;
  totalUnits: number;
  occupancyRate: number;
  avgRent: number;
  leasesExpiring30: number;
  leasesExpiring60: number;
  leasesExpiring90: number;
}

export interface RentalUnit {
  [key: string]: unknown;
  id: number;
  propertyId: number;
  propertyName: string;
  unitNumber: string;
  type: "Studio" | "1BR" | "2BR" | "3BR" | "4BR";
  sqft: number;
  marketRent: number;
  currentRent: number;
  status: "OCCUPIED" | "VACANT" | "NOTICE" | "PENDING";
  tenantName: string | null;
  leaseStart: string | null;
  leaseEnd: string | null;
}

export interface Budget {
  id: number;
  propertyId: number;
  year: number;
  category: string;
  budgetAmount: number;
}

export interface Actual {
  id: number;
  propertyId: number;
  year: number;
  month: number;
  category: string;
  actualAmount: number;
}

export interface NoiHistory {
  id: number;
  propertyId: number;
  month: string;
  noi: number;
  budget: number;
}

export interface Alert {
  id: number;
  propertyId: number;
  propertyName: string;
  type: "RENT_DELINQUENT" | "LEASE_EXPIRING" | "MAINTENANCE" | "VACANCY_HIGH" | "BUDGET_OVERRUN";
  severity: "HIGH" | "MEDIUM" | "LOW";
  message: string;
  createdAt: string;
  isRead: boolean;
}

export interface Deal {
  id: number;
  propertyAddress: string;
  city: string;
  state: string;
  type: string;
  units: number;
  askingPrice: number;
  status: "SCREENING" | "UNDERWRITING" | "DILIGENCE" | "LOI" | "PSA" | "CLOSED" | "DEAD";
  assignedTo: string;
  createdAt: string;
  updatedAt: string;
}

export interface KpiSummary {
  totalProperties: number;
  totalUnits: number;
  portfolioNoi: number;
  avgOccupancy: number;
  revenueMtd: number;
  activeDeals: number;
  vacantUnits: number;
  totalDelinquent: number;
  delinquent30: number;
  delinquent60: number;
  delinquent90Plus: number;
}

export interface DelinquentTenant {
  [key: string]: unknown;
  id: number;
  propertyId: number;
  propertyName: string;
  unitNumber: string;
  tenantName: string;
  balance: number;
  daysPastDue: number;
  lastPaymentDate: string;
  lastPaymentAmount: number;
  status: "30_DAY" | "60_DAY" | "90_PLUS" | "EVICTION";
}

// ── Internal helpers ───────────────────────────────────────────────────────────

function seededRandom(seed: number): () => number {
  let s = seed;
  return function () {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return ((s >>> 0) / 0xffffffff);
  };
}

function pick<T>(arr: T[], rng: () => number): T {
  return arr[Math.floor(rng() * arr.length)];
}

function randBetween(min: number, max: number, rng: () => number): number {
  return Math.round(min + rng() * (max - min));
}

function addMonths(base: Date, n: number): Date {
  const d = new Date(base);
  d.setMonth(d.getMonth() + n);
  return d;
}

function monthKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function monthLabel(d: Date): string {
  return d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
}

// ── Property names ─────────────────────────────────────────────────────────────

const PROPERTY_NAMES = [
  "Sunset Ridge Apartments",
  "Cedar Creek Village",
  "Maple Grove Residences",
  "Ironwood Commons",
  "Riverstone Flats",
  "Timberline Heights",
  "Harbor Pointe Apartments",
  "Willowbend Court",
  "Crestview Plaza",
  "Blue Heron Landing",
];

const CITIES: { city: string; state: string }[] = [
  { city: "Austin", state: "TX" },
  { city: "Nashville", state: "TN" },
  { city: "Phoenix", state: "AZ" },
  { city: "Denver", state: "CO" },
  { city: "Charlotte", state: "NC" },
  { city: "Raleigh", state: "NC" },
  { city: "Tampa", state: "FL" },
  { city: "Atlanta", state: "GA" },
  { city: "Dallas", state: "TX" },
  { city: "Orlando", state: "FL" },
];

const STREETS = [
  "Oak Lane", "Maple Drive", "Elm Street", "Cedar Ave", "Pine Road",
  "Birch Blvd", "Walnut Way", "Hickory Path", "Sycamore Ct", "Poplar St",
];

const TENANT_FIRST = ["James", "Maria", "Robert", "Patricia", "Michael", "Jennifer", "William", "Linda", "David", "Barbara"];
const TENANT_LAST = ["Johnson", "Williams", "Brown", "Jones", "Garcia", "Miller", "Davis", "Rodriguez", "Martinez", "Wilson"];

const DEAL_ADDRESSES = [
  "2801 Commerce St", "4455 N Loop Blvd", "7001 W 5th Ave", "1244 Industrial Park Dr",
  "890 Harbor View Rd", "3320 Peachtree Rd NE", "5500 Sunset Blvd", "2100 Congress Ave",
];

// ── Generators ─────────────────────────────────────────────────────────────────

export function generateProperties(count = 6): Property[] {
  const rng = seededRandom(42);
  return Array.from({ length: count }, (_, i) => {
    const loc = CITIES[i % CITIES.length];
    const units = pick([24, 36, 48, 60, 72, 96, 120], rng);
    const acqYear = 2018 + Math.floor(i / 2);
    return {
      id: i + 1,
      name: PROPERTY_NAMES[i % PROPERTY_NAMES.length],
      address: `${randBetween(100, 9999, rng)} ${STREETS[i % STREETS.length]}`,
      city: loc.city,
      state: loc.state,
      type: pick(["multifamily", "multifamily", "multifamily", "mixed-use", "commercial"] as const, rng),
      totalUnits: units,
      yearBuilt: randBetween(1985, 2015, rng),
      acquisitionDate: `${acqYear}-${String(randBetween(1, 12, rng)).padStart(2, "0")}-01`,
      acquisitionPrice: randBetween(2_000_000, 12_000_000, rng),
      currentValue: randBetween(3_000_000, 18_000_000, rng),
    };
  });
}

export function generateFinancialSnapshots(propertyId: number, months = 12): FinancialSnapshot[] {
  const rng = seededRandom(propertyId * 100 + 7);
  const baseIncome = randBetween(45_000, 120_000, rng);
  const baseExpense = Math.round(baseIncome * (0.38 + rng() * 0.08));
  const now = new Date(2025, 3, 1); // Apr 2025

  return Array.from({ length: months }, (_, i) => {
    const d = addMonths(now, -(months - 1 - i));
    const trend = 1 + i * 0.005;
    const incomeFuzz = 0.95 + rng() * 0.1;
    const expFuzz = 0.93 + rng() * 0.14;

    const grossRevenue = Math.round(baseIncome * trend * incomeFuzz);
    const otherIncome = Math.round(grossRevenue * (0.03 + rng() * 0.02));
    const totalIncome = grossRevenue + otherIncome;

    const totalExpenses = Math.round(baseExpense * trend * expFuzz);
    const rm = Math.round(totalExpenses * 0.22);
    const pm = Math.round(totalExpenses * 0.10);
    const utils = Math.round(totalExpenses * 0.15);
    const ins = Math.round(totalExpenses * 0.08);
    const tax = Math.round(totalExpenses * 0.28);
    const adv = Math.round(totalExpenses * 0.07);
    const admin = totalExpenses - rm - pm - utils - ins - tax - adv;

    const noi = totalIncome - totalExpenses;
    const debtService = Math.round(totalIncome * (0.28 + rng() * 0.04));
    const cashFlow = noi - debtService;

    return {
      id: propertyId * 1000 + i,
      propertyId,
      month: monthKey(d),
      grossRevenue,
      otherIncome,
      totalIncome,
      repairsMaintenance: rm,
      propertyManagement: pm,
      utilities: utils,
      insurance: ins,
      taxes: tax,
      advertising: adv,
      adminExpenses: admin,
      totalExpenses,
      noi,
      debtService,
      cashFlow,
    };
  });
}

export function generateOccupancySnapshots(propertyId: number, months = 12): OccupancySnapshot[] {
  const rng = seededRandom(propertyId * 200 + 13);
  const totalUnits = pick([24, 36, 48, 60, 72, 96], rng);
  const baseOccRate = 0.88 + rng() * 0.08;
  const now = new Date(2025, 3, 1);

  return Array.from({ length: months }, (_, i) => {
    const d = addMonths(now, -(months - 1 - i));
    const fuzz = -0.03 + rng() * 0.06;
    const occRate = Math.min(0.99, Math.max(0.72, baseOccRate + fuzz));
    const occupiedUnits = Math.round(totalUnits * occRate);
    const avgRent = randBetween(950, 1850, rng);

    return {
      id: propertyId * 1000 + i,
      propertyId,
      month: monthKey(d),
      occupiedUnits,
      totalUnits,
      occupancyRate: Math.round(occRate * 100 * 10) / 10,
      avgRent,
      leasesExpiring30: randBetween(1, Math.max(2, Math.floor(occupiedUnits * 0.05)), rng),
      leasesExpiring60: randBetween(2, Math.max(3, Math.floor(occupiedUnits * 0.08)), rng),
      leasesExpiring90: randBetween(3, Math.max(5, Math.floor(occupiedUnits * 0.12)), rng),
    };
  });
}

export function generateRentalUnits(propertyId: number, count = 24): RentalUnit[] {
  const rng = seededRandom(propertyId * 300 + 19);
  const propName = PROPERTY_NAMES[(propertyId - 1) % PROPERTY_NAMES.length];

  const UNIT_TYPES: Array<{ type: RentalUnit["type"]; sqft: [number, number]; marketRent: [number, number] }> = [
    { type: "Studio", sqft: [420, 580], marketRent: [950, 1150] },
    { type: "1BR",    sqft: [620, 820], marketRent: [1100, 1400] },
    { type: "2BR",    sqft: [900, 1150], marketRent: [1400, 1800] },
    { type: "3BR",    sqft: [1200, 1500], marketRent: [1750, 2200] },
    { type: "4BR",    sqft: [1500, 1900], marketRent: [2100, 2700] },
  ];

  const typeWeights = [0.10, 0.35, 0.40, 0.12, 0.03];
  const statuses: RentalUnit["status"][] = ["OCCUPIED", "OCCUPIED", "OCCUPIED", "OCCUPIED", "VACANT", "NOTICE", "PENDING"];

  return Array.from({ length: count }, (_, i) => {
    const r = rng();
    let typeIdx = 0;
    let acc = 0;
    for (let t = 0; t < typeWeights.length; t++) {
      acc += typeWeights[t];
      if (r < acc) { typeIdx = t; break; }
    }

    const ut = UNIT_TYPES[typeIdx];
    const status = pick(statuses, rng);
    const isOccupied = status === "OCCUPIED" || status === "NOTICE";
    const marketRent = randBetween(ut.marketRent[0], ut.marketRent[1], rng);
    const currentRent = isOccupied ? Math.round(marketRent * (0.92 + rng() * 0.12)) : 0;

    const leaseStartYear = isOccupied ? 2023 + Math.floor(rng() * 2) : null;
    const leaseStartMonth = isOccupied ? randBetween(1, 12, rng) : null;
    const leaseStart = leaseStartYear
      ? `${leaseStartYear}-${String(leaseStartMonth).padStart(2, "0")}-01`
      : null;
    const leaseEnd = leaseStart
      ? `${leaseStartYear! + 1}-${String(leaseStartMonth).padStart(2, "0")}-01`
      : null;

    const floor = Math.floor(i / 8) + 1;
    const unitNum = String(floor * 100 + (i % 8) + 1);

    return {
      id: propertyId * 1000 + i,
      propertyId,
      propertyName: propName,
      unitNumber: unitNum,
      type: ut.type,
      sqft: randBetween(ut.sqft[0], ut.sqft[1], rng),
      marketRent,
      currentRent,
      status,
      tenantName: isOccupied
        ? `${pick(TENANT_FIRST, rng)} ${pick(TENANT_LAST, rng)}`
        : null,
      leaseStart,
      leaseEnd,
    };
  });
}

export interface BudgetLine {
  category: string;
  budgetAmount: number;
  actualAmount: number;
  section: "income" | "expense" | "below_line";
}

export function generateBudgetVsActual(propertyId: number): BudgetLine[] {
  const rng = seededRandom(propertyId * 400 + 23);

  const grossRevenueBudget = randBetween(58_000, 115_000, rng);
  const lines: BudgetLine[] = [
    // Income
    { category: "Gross Potential Rent", section: "income", budgetAmount: grossRevenueBudget, actualAmount: Math.round(grossRevenueBudget * (0.94 + rng() * 0.1)) },
    { category: "Vacancy Loss",         section: "income", budgetAmount: -Math.round(grossRevenueBudget * 0.05), actualAmount: -Math.round(grossRevenueBudget * (0.04 + rng() * 0.04)) },
    { category: "Other Income",         section: "income", budgetAmount: Math.round(grossRevenueBudget * 0.04), actualAmount: Math.round(grossRevenueBudget * (0.03 + rng() * 0.03)) },
    // Expenses
    { category: "Repairs & Maintenance", section: "expense", budgetAmount: Math.round(grossRevenueBudget * 0.09), actualAmount: Math.round(grossRevenueBudget * (0.08 + rng() * 0.04)) },
    { category: "Property Management",   section: "expense", budgetAmount: Math.round(grossRevenueBudget * 0.08), actualAmount: Math.round(grossRevenueBudget * (0.07 + rng() * 0.02)) },
    { category: "Utilities",             section: "expense", budgetAmount: Math.round(grossRevenueBudget * 0.06), actualAmount: Math.round(grossRevenueBudget * (0.05 + rng() * 0.03)) },
    { category: "Insurance",             section: "expense", budgetAmount: Math.round(grossRevenueBudget * 0.03), actualAmount: Math.round(grossRevenueBudget * (0.03 + rng() * 0.01)) },
    { category: "Property Taxes",        section: "expense", budgetAmount: Math.round(grossRevenueBudget * 0.11), actualAmount: Math.round(grossRevenueBudget * (0.10 + rng() * 0.02)) },
    { category: "Advertising",           section: "expense", budgetAmount: Math.round(grossRevenueBudget * 0.025), actualAmount: Math.round(grossRevenueBudget * (0.02 + rng() * 0.01)) },
    { category: "Admin & Legal",         section: "expense", budgetAmount: Math.round(grossRevenueBudget * 0.02), actualAmount: Math.round(grossRevenueBudget * (0.015 + rng() * 0.01)) },
    // Below the line
    { category: "Debt Service",  section: "below_line", budgetAmount: Math.round(grossRevenueBudget * 0.30), actualAmount: Math.round(grossRevenueBudget * (0.29 + rng() * 0.02)) },
    { category: "CapEx Reserve", section: "below_line", budgetAmount: Math.round(grossRevenueBudget * 0.04), actualAmount: Math.round(grossRevenueBudget * (0.03 + rng() * 0.02)) },
  ];

  return lines;
}

export function generateBudgets(propertyId: number): Budget[] {
  const lines = generateBudgetVsActual(propertyId);
  return lines.map((l, i) => ({
    id: propertyId * 100 + i,
    propertyId,
    year: 2025,
    category: l.category,
    budgetAmount: l.budgetAmount,
  }));
}

export function generateActuals(propertyId: number): Actual[] {
  const lines = generateBudgetVsActual(propertyId);
  return lines.map((l, i) => ({
    id: propertyId * 100 + i,
    propertyId,
    year: 2025,
    month: 4,
    category: l.category,
    actualAmount: l.actualAmount,
  }));
}

export function generateNoiHistory(propertyId: number, months = 12): NoiHistory[] {
  const snapshots = generateFinancialSnapshots(propertyId, months);
  const rng = seededRandom(propertyId * 500 + 31);

  return snapshots.map((s, i) => ({
    id: propertyId * 1000 + i,
    propertyId,
    month: s.month,
    noi: s.noi,
    budget: Math.round(s.noi * (0.95 + rng() * 0.1)),
  }));
}

export function generateAlerts(): Alert[] {
  const rng = seededRandom(77);
  const properties = generateProperties();
  const types: Alert["type"][] = ["RENT_DELINQUENT", "LEASE_EXPIRING", "MAINTENANCE", "VACANCY_HIGH", "BUDGET_OVERRUN"];
  const severities: Alert["severity"][] = ["HIGH", "MEDIUM", "LOW"];

  const messages: Record<Alert["type"], string[]> = {
    RENT_DELINQUENT: ["Tenant 30+ days past due", "Balance over $2,000 outstanding", "Multiple missed payments"],
    LEASE_EXPIRING:  ["Lease expires in 28 days", "No renewal signed yet", "Tenant not responding"],
    MAINTENANCE:     ["HVAC unit needs servicing", "Roof inspection overdue", "Plumbing issue reported"],
    VACANCY_HIGH:    ["Vacancy above 12% for 60 days", "3 units vacant over 45 days", "Leasing velocity declining"],
    BUDGET_OVERRUN:  ["Repairs 18% over budget YTD", "Utilities 22% above plan", "Admin costs exceeded target"],
  };

  return Array.from({ length: 8 }, (_, i) => {
    const prop = pick(properties, rng);
    const type = pick(types, rng);
    return {
      id: i + 1,
      propertyId: prop.id,
      propertyName: prop.name,
      type,
      severity: pick(severities, rng),
      message: pick(messages[type], rng),
      createdAt: new Date(Date.now() - randBetween(0, 7 * 24 * 60 * 60 * 1000, rng)).toISOString(),
      isRead: rng() > 0.6,
    };
  });
}

export function generateDeals(propertyIds: number[]): Deal[] {
  const rng = seededRandom(55);
  const statuses: Deal["status"][] = ["SCREENING", "SCREENING", "UNDERWRITING", "DILIGENCE", "LOI", "PSA", "CLOSED", "DEAD"];
  const types = ["Multifamily", "Mixed-Use", "Commercial", "Multifamily", "Multifamily"];
  const assignees = ["Collin S.", "Dana R.", "Mike T.", "Priya K.", "Jordan B."];

  return Array.from({ length: 10 }, (_, i) => {
    const status = pick(statuses, rng);
    const units = randBetween(12, 96, rng);
    const pricePerUnit = randBetween(85_000, 180_000, rng);
    const daysAgo = randBetween(7, 90, rng);
    const createdAt = new Date(Date.now() - daysAgo * 86400000).toISOString();
    const updatedAt = new Date(Date.now() - randBetween(0, daysAgo, rng) * 86400000).toISOString();
    const loc = CITIES[i % CITIES.length];

    return {
      id: i + 1,
      propertyAddress: DEAL_ADDRESSES[i % DEAL_ADDRESSES.length],
      city: loc.city,
      state: loc.state,
      type: pick(types, rng),
      units,
      askingPrice: units * pricePerUnit,
      status,
      assignedTo: pick(assignees, rng),
      createdAt,
      updatedAt,
    };
  });
}

// ── Deal pipeline types ────────────────────────────────────────────────────────

export type DealOutcome = "IN_PROGRESS" | "PASS" | "FAIL" | "REVIEW";

export interface ScreeningCriterion {
  key: string;
  label: string;
  value: string;
  pass: boolean | null; // null = not yet evaluated
}

export interface UnderwritingAssumptions {
  purchasePrice: number;
  rehabBudget: number;
  closingCosts: number;
  grossRentMonthly: number;
  vacancyRate: number; // percent
  operatingExpenseRatio: number; // percent of EGR
  exitCapRate: number; // percent
  holdPeriodYears: number;
  loanAmount: number;
  interestRate: number; // percent
  amortizationYears: number;
  annualRentGrowth: number; // percent
  annualExpenseGrowth: number; // percent
}

export interface ProformaYear {
  year: number;
  grossRent: number;
  vacancy: number;
  effectiveRevenue: number;
  operatingExpenses: number;
  noi: number;
  debtService: number;
  cashFlow: number;
  dscr: number;
}

export interface LoanScenario {
  id: number;
  name: string;
  loanAmount: number;
  rate: number;
  termYears: number;
  ltv: number;
  monthlyPayment: number;
  annualDebtService: number;
  dscr: number;
}

export interface DiligenceItem {
  id: string;
  label: string;
  checked: boolean;
  notes: string;
  status: "pending" | "complete" | "flagged";
}

export interface DiligenceCategory {
  key: string;
  label: string;
  items: DiligenceItem[];
}

export interface RiskFlag {
  id: string;
  label: string;
  category: string;
  severity: "high" | "medium" | "low";
}

// ── Deal pipeline generators ───────────────────────────────────────────────────

export function generateScreeningCriteria(dealId: number): ScreeningCriterion[] {
  const rng = seededRandom(dealId * 777 + 13);

  const criteria: Array<{ key: string; label: string; valueGen: () => string; passLogic: (v: string) => boolean }> = [
    {
      key: "min_units",
      label: "Minimum Unit Count",
      valueGen: () => String(randBetween(10, 120, rng)),
      passLogic: (v) => parseInt(v) >= 20,
    },
    {
      key: "max_price_per_unit",
      label: "Price / Unit",
      valueGen: () => `$${(randBetween(70_000, 200_000, rng)).toLocaleString()}`,
      passLogic: (v) => parseInt(v.replace(/[$,]/g, "")) <= 150_000,
    },
    {
      key: "market_cap_rate",
      label: "Market Cap Rate",
      valueGen: () => `${(4.5 + rng() * 3).toFixed(1)}%`,
      passLogic: (v) => parseFloat(v) >= 5.5,
    },
    {
      key: "year_built",
      label: "Year Built",
      valueGen: () => String(randBetween(1975, 2015, rng)),
      passLogic: (v) => parseInt(v) >= 1985,
    },
    {
      key: "occupancy",
      label: "Current Occupancy",
      valueGen: () => `${randBetween(72, 98, rng)}%`,
      passLogic: (v) => parseFloat(v) >= 80,
    },
    {
      key: "market_vacancy",
      label: "Market Vacancy Rate",
      valueGen: () => `${(2 + rng() * 8).toFixed(1)}%`,
      passLogic: (v) => parseFloat(v) <= 7,
    },
    {
      key: "crime_index",
      label: "Crime Index",
      valueGen: () => String(randBetween(20, 90, rng)),
      passLogic: (v) => parseInt(v) <= 60,
    },
    {
      key: "flood_zone",
      label: "Flood Zone",
      valueGen: () => pick(["Zone X", "Zone X", "Zone X", "Zone AE", "Zone AH"], rng),
      passLogic: (v) => v === "Zone X",
    },
    {
      key: "walk_score",
      label: "Walk Score",
      valueGen: () => String(randBetween(30, 95, rng)),
      passLogic: (v) => parseInt(v) >= 50,
    },
    {
      key: "school_rating",
      label: "School District Rating",
      valueGen: () => `${randBetween(3, 10, rng)}/10`,
      passLogic: (v) => parseInt(v) >= 6,
    },
  ];

  return criteria.map(({ key, label, valueGen, passLogic }) => {
    const value = valueGen();
    const pass = rng() > 0.15 ? passLogic(value) : null;
    return { key, label, value, pass };
  });
}

export function generateUnderwritingAssumptions(dealId: number): UnderwritingAssumptions {
  const rng = seededRandom(dealId * 333 + 55);
  const units = randBetween(20, 80, rng);
  const pricePerUnit = randBetween(90_000, 160_000, rng);
  const purchasePrice = units * pricePerUnit;
  const rehabBudget = Math.round(purchasePrice * (0.02 + rng() * 0.08));
  const closingCosts = Math.round(purchasePrice * (0.02 + rng() * 0.02));
  const avgRent = randBetween(900, 1800, rng);
  const grossRentMonthly = units * avgRent;
  const ltv = 0.65 + rng() * 0.15;
  const loanAmount = Math.round(purchasePrice * ltv);

  return {
    purchasePrice,
    rehabBudget,
    closingCosts,
    grossRentMonthly,
    vacancyRate: Math.round((4 + rng() * 8) * 10) / 10,
    operatingExpenseRatio: Math.round((35 + rng() * 15) * 10) / 10,
    exitCapRate: Math.round((5 + rng() * 3) * 10) / 10,
    holdPeriodYears: pick([5, 7, 10], rng),
    loanAmount,
    interestRate: Math.round((5 + rng() * 3) * 100) / 100,
    amortizationYears: pick([25, 30], rng),
    annualRentGrowth: Math.round((2 + rng() * 2) * 10) / 10,
    annualExpenseGrowth: Math.round((2 + rng() * 1.5) * 10) / 10,
  };
}

export function buildProforma(assumptions: UnderwritingAssumptions): ProformaYear[] {
  const {
    grossRentMonthly,
    vacancyRate,
    operatingExpenseRatio,
    loanAmount,
    interestRate,
    amortizationYears,
    holdPeriodYears,
    annualRentGrowth,
    annualExpenseGrowth,
  } = assumptions;

  // Monthly payment using standard mortgage formula
  const monthlyRate = interestRate / 100 / 12;
  const n = amortizationYears * 12;
  const monthlyPayment = monthlyRate === 0
    ? loanAmount / n
    : loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1);
  const annualDebtService = Math.round(monthlyPayment * 12);

  return Array.from({ length: holdPeriodYears }, (_, i) => {
    const yearIdx = i + 1;
    const rentGrowthFactor = Math.pow(1 + annualRentGrowth / 100, i);
    const expGrowthFactor = Math.pow(1 + annualExpenseGrowth / 100, i);

    const grossRent = Math.round(grossRentMonthly * 12 * rentGrowthFactor);
    const vacancy = Math.round(grossRent * (vacancyRate / 100));
    const effectiveRevenue = grossRent - vacancy;
    const operatingExpenses = Math.round(effectiveRevenue * (operatingExpenseRatio / 100) * expGrowthFactor);
    const noi = effectiveRevenue - operatingExpenses;
    const cashFlow = noi - annualDebtService;
    const dscr = annualDebtService > 0 ? Math.round((noi / annualDebtService) * 100) / 100 : 0;

    return { year: yearIdx, grossRent, vacancy, effectiveRevenue, operatingExpenses, noi, debtService: annualDebtService, cashFlow, dscr };
  });
}

export function generateLoanScenarios(assumptions: UnderwritingAssumptions): LoanScenario[] {
  const { purchasePrice, interestRate, amortizationYears } = assumptions;

  const scenarios = [
    { name: "Conservative 65% LTV", ltv: 0.65, rateAdj: 0 },
    { name: "Standard 75% LTV", ltv: 0.75, rateAdj: 0.25 },
    { name: "Aggressive 80% LTV", ltv: 0.80, rateAdj: 0.50 },
  ];

  return scenarios.map((s, i) => {
    const loanAmount = Math.round(purchasePrice * s.ltv);
    const rate = Math.round((interestRate + s.rateAdj) * 100) / 100;
    const monthlyRate = rate / 100 / 12;
    const n = amortizationYears * 12;
    const monthlyPayment = monthlyRate === 0
      ? loanAmount / n
      : loanAmount * (monthlyRate * Math.pow(1 + monthlyRate, n)) / (Math.pow(1 + monthlyRate, n) - 1);
    const annualDebtService = Math.round(monthlyPayment * 12);
    const proforma = buildProforma({ ...assumptions, loanAmount, interestRate: rate });
    const dscr = proforma[0]?.dscr ?? 0;

    return {
      id: i + 1,
      name: s.name,
      loanAmount,
      rate,
      termYears: amortizationYears,
      ltv: s.ltv * 100,
      monthlyPayment: Math.round(monthlyPayment),
      annualDebtService,
      dscr,
    };
  });
}

export function generateDiligenceChecklist(dealId: number): DiligenceCategory[] {
  const rng = seededRandom(dealId * 444 + 7);

  function makeItem(id: string, label: string): DiligenceItem {
    const rand = rng();
    const checked = rand > 0.45;
    const flagged = !checked && rand < 0.15;
    return {
      id,
      label,
      checked,
      notes: checked ? "" : flagged ? "Needs follow-up before proceeding." : "",
      status: checked ? "complete" : flagged ? "flagged" : "pending",
    };
  }

  return [
    {
      key: "physical",
      label: "Physical Inspection",
      items: [
        makeItem("roof", "Roof Condition & Remaining Life"),
        makeItem("hvac", "HVAC Systems — Age & Condition"),
        makeItem("plumbing", "Plumbing & Water Heaters"),
        makeItem("electrical", "Electrical Panels & Wiring"),
        makeItem("structural", "Structural / Foundation Inspection"),
        makeItem("parking", "Parking Lot Condition"),
        makeItem("landscaping", "Exterior & Landscaping"),
      ],
    },
    {
      key: "environmental",
      label: "Environmental",
      items: [
        makeItem("phase1", "Phase I ESA Completed"),
        makeItem("phase2", "Phase II ESA (if triggered)"),
        makeItem("asbestos", "Asbestos Survey"),
        makeItem("lead", "Lead Paint Assessment"),
        makeItem("mold", "Mold Inspection"),
      ],
    },
    {
      key: "legal",
      label: "Legal & Title",
      items: [
        makeItem("title", "Title Search & Title Insurance"),
        makeItem("survey", "ALTA Survey"),
        makeItem("zoning", "Zoning Confirmation"),
        makeItem("liens", "Lien Search — Clear Title"),
        makeItem("lawsuits", "Pending Litigation Review"),
        makeItem("leases", "All Tenant Leases Reviewed"),
      ],
    },
    {
      key: "financial",
      label: "Financial Verification",
      items: [
        makeItem("rent_roll", "Rent Roll Audit — Verified Against Leases"),
        makeItem("t12", "T-12 Income Statement Review"),
        makeItem("tax_returns", "3 Years of Tax Returns"),
        makeItem("insurance", "Insurance Policies Reviewed"),
        makeItem("utilities", "12 Months of Utility Bills"),
      ],
    },
    {
      key: "market",
      label: "Market Analysis",
      items: [
        makeItem("comps", "Comparable Sales Analysis"),
        makeItem("submarket", "Submarket Vacancy & Absorption Report"),
        makeItem("demand", "Demand Drivers & Employment Base"),
        makeItem("risks", "Risk Factor Summary Completed"),
      ],
    },
  ];
}

export function generateRiskFlags(dealId: number): RiskFlag[] {
  const rng = seededRandom(dealId * 222 + 99);
  const allFlags: RiskFlag[] = [
    { id: "rf1", label: "Roof replacement needed within 3 years", category: "Physical", severity: "high" },
    { id: "rf2", label: "Phase II ESA not yet ordered", category: "Environmental", severity: "medium" },
    { id: "rf3", label: "Two units under rent-control ordinance", category: "Legal", severity: "medium" },
    { id: "rf4", label: "T-12 shows 15% vacancy — above market", category: "Financial", severity: "high" },
    { id: "rf5", label: "HVAC units 14+ years old", category: "Physical", severity: "medium" },
    { id: "rf6", label: "Pending HOA special assessment", category: "Legal", severity: "low" },
    { id: "rf7", label: "Major employer relocation risk", category: "Market", severity: "high" },
    { id: "rf8", label: "Insurance quote 22% above UW assumption", category: "Financial", severity: "medium" },
    { id: "rf9", label: "Survey reveals encroachment on NE corner", category: "Legal", severity: "low" },
    { id: "rf10", label: "Lead paint found in 3 pre-1978 units", category: "Environmental", severity: "high" },
  ];

  const count = randBetween(2, 5, rng);
  const shuffled = [...allFlags].sort(() => rng() - 0.5);
  return shuffled.slice(0, count);
}

export function generateDelinquentTenants(): DelinquentTenant[] {
  const rng = seededRandom(88);
  const properties = generateProperties();
  const statuses: DelinquentTenant["status"][] = ["30_DAY", "30_DAY", "60_DAY", "90_PLUS", "EVICTION"];

  return Array.from({ length: 12 }, (_, i) => {
    const prop = pick(properties, rng);
    const status = pick(statuses, rng);
    const daysPastDue = status === "30_DAY" ? randBetween(30, 59, rng)
      : status === "60_DAY" ? randBetween(60, 89, rng)
      : status === "90_PLUS" ? randBetween(90, 150, rng)
      : randBetween(120, 200, rng);
    const balance = randBetween(800, 6500, rng);
    const floor = Math.floor(i / 4) + 1;
    const unitNum = String(floor * 100 + (i % 8) + 1);
    const lastPaymentDate = new Date(Date.now() - daysPastDue * 86400000).toISOString().split("T")[0];

    return {
      id: i + 1,
      propertyId: prop.id,
      propertyName: prop.name,
      unitNumber: unitNum,
      tenantName: `${pick(TENANT_FIRST, rng)} ${pick(TENANT_LAST, rng)}`,
      balance,
      daysPastDue,
      lastPaymentDate,
      lastPaymentAmount: randBetween(500, 1800, rng),
      status,
    };
  });
}

export function generateKpiSummary(): KpiSummary {
  const properties = generateProperties();
  const totalUnits = properties.reduce((sum, p) => sum + p.totalUnits, 0);
  const rng = seededRandom(99);

  const avgOccupancy = 89.4 + rng() * 4;
  const vacantUnits = Math.round(totalUnits * (1 - avgOccupancy / 100));
  const portfolioNoi = properties.reduce((sum, p) => {
    const snaps = generateFinancialSnapshots(p.id, 1);
    return sum + snaps[0].noi;
  }, 0);

  const revenueMtd = properties.reduce((sum, p) => {
    const snaps = generateFinancialSnapshots(p.id, 1);
    return sum + snaps[0].totalIncome;
  }, 0);

  const delinquents = generateDelinquentTenants();
  const totalDelinquent = delinquents.reduce((s, d) => s + d.balance, 0);
  const delinquent30 = delinquents.filter(d => d.status === "30_DAY").reduce((s, d) => s + d.balance, 0);
  const delinquent60 = delinquents.filter(d => d.status === "60_DAY").reduce((s, d) => s + d.balance, 0);
  const delinquent90Plus = delinquents.filter(d => d.status === "90_PLUS" || d.status === "EVICTION").reduce((s, d) => s + d.balance, 0);

  return {
    totalProperties: properties.length,
    totalUnits,
    portfolioNoi,
    avgOccupancy: Math.round(avgOccupancy * 10) / 10,
    revenueMtd,
    activeDeals: 4,
    vacantUnits,
    totalDelinquent,
    delinquent30,
    delinquent60,
    delinquent90Plus,
  };
}

// ── Aggregated helpers for charts ─────────────────────────────────────────────

export interface AggregatedMonthlyFinancials {
  month: string;
  label: string;
  income: number;
  expense: number;
  noi: number;
}

export function aggregateFinancials(
  properties: Property[],
  months = 12
): AggregatedMonthlyFinancials[] {
  const map = new Map<string, AggregatedMonthlyFinancials>();

  for (const prop of properties) {
    const snaps = generateFinancialSnapshots(prop.id, months);
    for (const s of snaps) {
      const existing = map.get(s.month);
      if (existing) {
        existing.income += s.totalIncome;
        existing.expense += s.totalExpenses;
        existing.noi += s.noi;
      } else {
        const d = new Date(s.month + "-01");
        map.set(s.month, {
          month: s.month,
          label: monthLabel(d),
          income: s.totalIncome,
          expense: s.totalExpenses,
          noi: s.noi,
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
}

export interface AggregatedNoi {
  month: string;
  label: string;
  noi: number;
  budget: number;
}

export function aggregateNoi(
  properties: Property[],
  months = 12
): AggregatedNoi[] {
  const map = new Map<string, AggregatedNoi>();

  for (const prop of properties) {
    const history = generateNoiHistory(prop.id, months);
    for (const h of history) {
      const existing = map.get(h.month);
      if (existing) {
        existing.noi += h.noi;
        existing.budget += h.budget;
      } else {
        const d = new Date(h.month + "-01");
        map.set(h.month, {
          month: h.month,
          label: monthLabel(d),
          noi: h.noi,
          budget: h.budget,
        });
      }
    }
  }

  return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
}

export interface AggregatedOccupancy {
  occupied: number;
  vacant: number;
  total: number;
  rate: number;
}

export function aggregateOccupancy(properties: Property[]): AggregatedOccupancy {
  let occupied = 0;
  let total = 0;

  for (const prop of properties) {
    const snaps = generateOccupancySnapshots(prop.id, 1);
    const latest = snaps[0];
    occupied += latest.occupiedUnits;
    total += latest.totalUnits;
  }

  const vacant = total - occupied;
  return { occupied, vacant, total, rate: total > 0 ? Math.round((occupied / total) * 1000) / 10 : 0 };
}

export interface RentMixItem {
  unitType: string;
  avgRent: number;
  count: number;
}

export function aggregateRentMix(properties: Property[]): RentMixItem[] {
  const map = new Map<string, { totalRent: number; count: number }>();

  for (const prop of properties) {
    const units = generateRentalUnits(prop.id, prop.totalUnits > 0 ? Math.min(prop.totalUnits, 32) : 24);
    for (const u of units) {
      if (u.status !== "OCCUPIED" && u.status !== "NOTICE") continue;
      const existing = map.get(u.type);
      if (existing) {
        existing.totalRent += u.currentRent;
        existing.count += 1;
      } else {
        map.set(u.type, { totalRent: u.currentRent, count: 1 });
      }
    }
  }

  const order = ["Studio", "1BR", "2BR", "3BR", "4BR"];
  return order
    .filter((t) => map.has(t))
    .map((t) => {
      const { totalRent, count } = map.get(t)!;
      return { unitType: t, avgRent: count > 0 ? Math.round(totalRent / count) : 0, count };
    });
}

export interface PropertyFinancialSummary {
  [key: string]: unknown;
  propertyId: number;
  propertyName: string;
  city: string;
  state: string;
  totalUnits: number;
  grossRevenue: number;
  totalExpenses: number;
  noi: number;
  noiMargin: number;
  cashFlow: number;
  occupancyRate: number;
}

export function generatePropertyFinancialSummaries(): PropertyFinancialSummary[] {
  const properties = generateProperties();

  return properties.map((prop) => {
    const snaps = generateFinancialSnapshots(prop.id, 1);
    const occ = generateOccupancySnapshots(prop.id, 1);
    const s = snaps[0];
    const o = occ[0];

    return {
      propertyId: prop.id,
      propertyName: prop.name,
      city: prop.city,
      state: prop.state,
      totalUnits: prop.totalUnits,
      grossRevenue: s.grossRevenue,
      totalExpenses: s.totalExpenses,
      noi: s.noi,
      noiMargin: s.totalIncome > 0 ? Math.round((s.noi / s.totalIncome) * 1000) / 10 : 0,
      cashFlow: s.cashFlow,
      occupancyRate: o.occupancyRate,
    };
  });
}

// ── Operations module types & generators ────────────────────────────────────────

// ── Tracking ──────────────────────────────────────────────────────────────────

export interface TrackingLineItem {
  id: string;
  category: string;
  section: "income" | "expense";
  annualBudget: number;
  mtdActual: number;
  ytdActual: number;
  ytdBudget: number;
  varianceDollar: number;
  variancePct: number;
}

export interface TrackingPropertyRow {
  [key: string]: unknown;
  propertyId: number;
  propertyName: string;
  city: string;
  state: string;
  totalUnits: number;
  occupancyPct: number;
  noi: number;
  budget: number;
  varianceDollar: number;
  variancePct: number;
  alertCount: number;
  status: "on_track" | "watch" | "alert";
}

export function generateTrackingData(propertyId: number): TrackingLineItem[] {
  const rng = seededRandom(propertyId * 600 + 41);
  const base = randBetween(55_000, 110_000, rng);

  function line(
    id: string,
    category: string,
    section: "income" | "expense",
    budgetFraction: number,
    fuzz: number
  ): TrackingLineItem {
    const annualBudget = Math.round(base * budgetFraction);
    const monthFraction = (3 + rng() * 1.5) / 12;
    const ytdBudget = Math.round(annualBudget * monthFraction);
    const ytdActual = Math.round(ytdBudget * (1 + (rng() * 2 - 1) * fuzz));
    const mtdActual = Math.round(ytdActual / Math.max(1, Math.round(monthFraction * 12)));
    const varianceDollar = ytdActual - ytdBudget;
    const variancePct = ytdBudget !== 0 ? Math.round((varianceDollar / Math.abs(ytdBudget)) * 1000) / 10 : 0;
    return { id, category, section, annualBudget, mtdActual, ytdActual, ytdBudget, varianceDollar, variancePct };
  }

  return [
    line("gpr",   "Gross Potential Rent",   "income",  1.0,   0.05),
    line("vac",   "Vacancy Loss",            "income", -0.05,  0.30),
    line("other", "Other Income",             "income",  0.04,  0.20),
    line("rm",    "Repairs & Maintenance",   "expense", 0.09,  0.25),
    line("pm",    "Property Management",     "expense", 0.08,  0.10),
    line("utils", "Utilities",               "expense", 0.06,  0.20),
    line("ins",   "Insurance",               "expense", 0.03,  0.08),
    line("tax",   "Property Taxes",          "expense", 0.11,  0.05),
    line("adv",   "Advertising",             "expense", 0.025, 0.35),
    line("admin", "Admin & Legal",           "expense", 0.02,  0.20),
  ];
}

export function generatePortfolioTrackingRows(): TrackingPropertyRow[] {
  const properties = generateProperties();
  return properties.map((prop) => {
    const rng = seededRandom(prop.id * 700 + 17);
    const snaps = generateFinancialSnapshots(prop.id, 1);
    const occ = generateOccupancySnapshots(prop.id, 1);
    const s = snaps[0];
    const o = occ[0];
    const budget = Math.round(s.noi * (0.92 + rng() * 0.16));
    const varianceDollar = s.noi - budget;
    const variancePct = budget !== 0 ? Math.round((varianceDollar / Math.abs(budget)) * 1000) / 10 : 0;
    const alertCount = randBetween(0, 3, rng);
    const status: TrackingPropertyRow["status"] =
      alertCount >= 2 ? "alert" : alertCount === 1 ? "watch" : "on_track";
    return {
      propertyId: prop.id,
      propertyName: prop.name,
      city: prop.city,
      state: prop.state,
      totalUnits: prop.totalUnits,
      occupancyPct: o.occupancyRate,
      noi: s.noi,
      budget,
      varianceDollar,
      variancePct,
      alertCount,
      status,
    };
  });
}

// ── Onboarding ────────────────────────────────────────────────────────────────

export interface OnboardingItem {
  id: string;
  label: string;
  checked: boolean;
  notes: string;
  status: "pending" | "complete" | "flagged";
}

export interface OnboardingCategory {
  key: string;
  label: string;
  items: OnboardingItem[];
}

export interface OnboardingProperty {
  propertyId: number;
  propertyName: string;
  address: string;
  city: string;
  state: string;
  goLiveDate: string;
  completionPct: number;
  categories: OnboardingCategory[];
}

export function generateOnboardingChecklist(propertyId: number): OnboardingCategory[] {
  const rng = seededRandom(propertyId * 800 + 53);

  function makeItem(id: string, label: string): OnboardingItem {
    const rand = rng();
    const checked = rand > 0.40;
    const flagged = !checked && rand < 0.12;
    return {
      id,
      label,
      checked,
      notes: flagged ? "Action required — follow up with PM." : "",
      status: checked ? "complete" : flagged ? "flagged" : "pending",
    };
  }

  return [
    {
      key: "pm_setup",
      label: "PM Setup",
      items: [
        makeItem("pm_system", "Property management system configured"),
        makeItem("bank_accounts", "Operating & security deposit bank accounts opened"),
        makeItem("insurance", "Property & liability insurance bound"),
        makeItem("vendor_contracts", "Vendor contracts executed (landscaping, trash, HVAC)"),
        makeItem("utility_transfer", "Utilities transferred to management"),
        makeItem("keys_access", "Keys, fobs, and codes transferred to PM"),
      ],
    },
    {
      key: "legal",
      label: "Legal",
      items: [
        makeItem("entity_formation", "Ownership entity formation confirmed"),
        makeItem("lease_templates", "Lease templates reviewed & approved"),
        makeItem("eviction_procedures", "Eviction procedures & attorney retained"),
        makeItem("compliance_review", "State/local compliance review complete"),
        makeItem("fair_housing", "Fair housing training completed"),
      ],
    },
    {
      key: "staffing",
      label: "Staffing",
      items: [
        makeItem("pm_hired", "Property manager hired & onboarded"),
        makeItem("maintenance_team", "Maintenance technician assigned"),
        makeItem("leasing_agent", "Leasing agent assigned"),
        makeItem("emergency_contact", "24/7 emergency contact protocol established"),
      ],
    },
    {
      key: "marketing",
      label: "Marketing",
      items: [
        makeItem("photos", "Professional photos completed"),
        makeItem("listings", "Listings live on Zillow, Apartments.com, etc."),
        makeItem("website", "Property website or landing page live"),
        makeItem("signage", "Signage installed"),
        makeItem("social_media", "Social media profiles created"),
      ],
    },
    {
      key: "physical",
      label: "Physical",
      items: [
        makeItem("unit_inspections", "All unit inspections completed"),
        makeItem("make_ready", "Make-ready units completed"),
        makeItem("common_areas", "Common areas cleaned & prepped"),
        makeItem("landscaping", "Landscaping cleaned up"),
        makeItem("hvac_service", "HVAC systems serviced"),
      ],
    },
    {
      key: "systems",
      label: "Systems",
      items: [
        makeItem("access_control", "Access control system operational"),
        makeItem("cameras", "Security cameras installed & recording"),
        makeItem("maintenance_portal", "Maintenance request portal active"),
        makeItem("tenant_portal", "Tenant portal invites sent"),
        makeItem("accounting_setup", "Accounting chart of accounts set up"),
      ],
    },
  ];
}

export function generateOnboardingProperties(): OnboardingProperty[] {
  const properties = generateProperties();
  return properties.map((prop) => {
    const categories = generateOnboardingChecklist(prop.id);
    const allItems = categories.flatMap((c) => c.items);
    const checkedCount = allItems.filter((i) => i.checked).length;
    const completionPct = allItems.length > 0 ? Math.round((checkedCount / allItems.length) * 100) : 0;
    const rng = seededRandom(prop.id * 900 + 3);
    const daysUntilGoLive = randBetween(7, 90, rng);
    const goLiveDate = new Date(Date.now() + daysUntilGoLive * 86400000).toISOString().split("T")[0];
    return {
      propertyId: prop.id,
      propertyName: prop.name,
      address: prop.address,
      city: prop.city,
      state: prop.state,
      goLiveDate,
      completionPct,
      categories,
    };
  });
}

// ── PlanLock ──────────────────────────────────────────────────────────────────

export type PlanLockState = "DRAFT" | "PENDING" | "LOCKED" | "AMENDED";

export interface PlanGate {
  id: string;
  order: number;
  label: string;
  description: string;
  isComplete: boolean;
}

export interface PlanApproval {
  id: string;
  department: string;
  approverName: string;
  isApproved: boolean;
  approvedAt: string | null;
  notes: string;
}

export interface PlanAmendment {
  id: string;
  requestedBy: string;
  requestedAt: string;
  reason: string;
  changesSummary: string;
  status: "pending" | "approved" | "rejected";
  resolvedAt: string | null;
}

export interface PlanBudgetLine {
  id: string;
  category: string;
  section: "income" | "expense";
  annualAmount: number;
}

export interface PlanLockData {
  propertyId: number;
  propertyName: string;
  state: PlanLockState;
  lockedAt: string | null;
  lockedBy: string | null;
  submittedAt: string | null;
  gates: PlanGate[];
  approvals: PlanApproval[];
  budget: PlanBudgetLine[];
  amendments: PlanAmendment[];
}

export function generatePlanLock(propertyId: number): PlanLockData {
  const rng = seededRandom(propertyId * 950 + 11);
  const properties = generateProperties();
  const prop = properties.find((p) => p.id === propertyId) ?? properties[0];

  const states: PlanLockState[] = ["DRAFT", "PENDING", "LOCKED", "LOCKED", "AMENDED"];
  const state = states[propertyId % states.length];

  const approvers = ["Collin S.", "Dana R.", "Mike T.", "Priya K.", "Jordan B."];
  const departments = ["Acquisitions", "Finance", "Operations", "Legal", "Asset Mgmt"];

  const gateItems: Array<{ label: string; description: string }> = [
    { label: "Annual Budget Approved", description: "Full income and expense budget reviewed and signed off." },
    { label: "Business Plan Finalized", description: "Property business plan document completed and uploaded." },
    { label: "Financing Confirmed", description: "Loan terms confirmed and term sheet received." },
    { label: "Insurance Bound", description: "All required policies are in force." },
    { label: "PM Contract Executed", description: "Property management agreement signed by all parties." },
    { label: "Legal Review Complete", description: "Counsel has reviewed and approved all key agreements." },
  ];

  const gates: PlanGate[] = gateItems.map((g, i) => ({
    id: `gate_${i}`,
    order: i + 1,
    label: g.label,
    description: g.description,
    isComplete: state === "LOCKED" || state === "AMENDED" || rng() > 0.45,
  }));

  const approvals: PlanApproval[] = departments.map((dept, i) => {
    const isApproved = state === "LOCKED" || state === "AMENDED" || rng() > 0.5;
    const approvedAt = isApproved
      ? new Date(Date.now() - randBetween(1, 14, rng) * 86400000).toISOString()
      : null;
    return {
      id: `appr_${i}`,
      department: dept,
      approverName: approvers[i % approvers.length],
      isApproved,
      approvedAt,
      notes: isApproved ? "" : "Awaiting review.",
    };
  });

  const base = randBetween(60_000, 115_000, rng);
  const budget: PlanBudgetLine[] = [
    { id: "b_gpr",   category: "Gross Potential Rent",  section: "income",  annualAmount: base },
    { id: "b_vac",   category: "Vacancy Loss",           section: "income",  annualAmount: -Math.round(base * 0.05) },
    { id: "b_other", category: "Other Income",           section: "income",  annualAmount: Math.round(base * 0.04) },
    { id: "b_rm",    category: "Repairs & Maintenance",  section: "expense", annualAmount: Math.round(base * 0.09) },
    { id: "b_pm",    category: "Property Management",    section: "expense", annualAmount: Math.round(base * 0.08) },
    { id: "b_utils", category: "Utilities",              section: "expense", annualAmount: Math.round(base * 0.06) },
    { id: "b_ins",   category: "Insurance",              section: "expense", annualAmount: Math.round(base * 0.03) },
    { id: "b_tax",   category: "Property Taxes",         section: "expense", annualAmount: Math.round(base * 0.11) },
    { id: "b_adv",   category: "Advertising",            section: "expense", annualAmount: Math.round(base * 0.025) },
    { id: "b_admin", category: "Admin & Legal",          section: "expense", annualAmount: Math.round(base * 0.02) },
  ];

  const amendments: PlanAmendment[] = state === "AMENDED" || state === "LOCKED"
    ? [
        {
          id: "amd_1",
          requestedBy: approvers[0],
          requestedAt: new Date(Date.now() - 5 * 86400000).toISOString(),
          reason: "Insurance premium came in 18% over underwritten assumption.",
          changesSummary: "Increased insurance line item by $3,200 annually; adjusted NOI accordingly.",
          status: state === "LOCKED" ? "approved" : "pending",
          resolvedAt: state === "LOCKED" ? new Date(Date.now() - 2 * 86400000).toISOString() : null,
        },
      ]
    : [];

  const isLocked = state === "LOCKED" || state === "AMENDED";
  const lockedAt = isLocked ? new Date(Date.now() - randBetween(3, 30, rng) * 86400000).toISOString() : null;
  const submittedAt = state !== "DRAFT"
    ? new Date(Date.now() - randBetween(15, 45, rng) * 86400000).toISOString()
    : null;

  return {
    propertyId: prop.id,
    propertyName: prop.name,
    state,
    lockedAt,
    lockedBy: isLocked ? approvers[0] : null,
    submittedAt,
    gates,
    approvals,
    budget,
    amendments,
  };
}

export interface PlanLockPropertyRow {
  propertyId: number;
  propertyName: string;
  city: string;
  state: string;
  planState: PlanLockState;
  lockedAt: string | null;
  approvalCount: number;
  totalApprovals: number;
}

export function generatePlanLockProperties(): PlanLockPropertyRow[] {
  const properties = generateProperties();
  return properties.map((prop) => {
    const plan = generatePlanLock(prop.id);
    return {
      propertyId: prop.id,
      propertyName: prop.name,
      city: prop.city,
      state: prop.state,
      planState: plan.state,
      lockedAt: plan.lockedAt,
      approvalCount: plan.approvals.filter((a) => a.isApproved).length,
      totalApprovals: plan.approvals.length,
    };
  });
}

// ── CapEx ──────────────────────────────────────────────────────────────────────

export type CapExItemStatus = "planned" | "in_progress" | "complete";

export interface UnitTurn {
  [key: string]: unknown;
  id: string;
  unitNumber: string;
  scope: string;
  budget: number;
  actual: number;
  status: CapExItemStatus;
  startDate: string | null;
  completeDate: string | null;
  vendor: string;
}

export interface ExteriorItem {
  [key: string]: unknown;
  id: string;
  category: string;
  description: string;
  budget: number;
  actual: number;
  vendor: string;
  status: CapExItemStatus;
}

export interface CapExSignOff {
  id: string;
  department: string;
  signerName: string;
  signedAt: string;
  notes: string;
}

export interface CapExProject {
  propertyId: number;
  propertyName: string;
  totalBudget: number;
  totalSpent: number;
  percentComplete: number;
  unitTurns: UnitTurn[];
  exteriorItems: ExteriorItem[];
  signOffs: CapExSignOff[];
}

export function generateCapExProject(propertyId: number): CapExProject {
  const rng = seededRandom(propertyId * 1100 + 67);
  const properties = generateProperties();
  const prop = properties.find((p) => p.id === propertyId) ?? properties[0];

  const turnScopes = [
    "Full Rehab (flooring, paint, fixtures, appliances)",
    "Paint & Flooring Only",
    "Kitchen & Bath Update",
    "Appliance Replacement",
    "Flooring Only",
    "Deep Clean & Touch-Up",
  ];

  const vendors = ["ProRehab LLC", "Apex Contractors", "Summit Builders", "First Class Finish", "Reliable Works"];
  const statuses: CapExItemStatus[] = ["planned", "planned", "in_progress", "in_progress", "complete", "complete"];

  const unitTurnCount = randBetween(4, 10, rng);
  const unitTurns: UnitTurn[] = Array.from({ length: unitTurnCount }, (_, i) => {
    const status = pick(statuses, rng);
    const budget = randBetween(3_500, 18_000, rng);
    const actual = status === "planned" ? 0 : Math.round(budget * (0.7 + rng() * 0.5));
    const floor = Math.floor(i / 4) + 1;
    const startDate = status !== "planned"
      ? new Date(Date.now() - randBetween(14, 60, rng) * 86400000).toISOString().split("T")[0]
      : null;
    const completeDate = status === "complete"
      ? new Date(Date.now() - randBetween(1, 14, rng) * 86400000).toISOString().split("T")[0]
      : null;
    return {
      id: `ut_${propertyId}_${i}`,
      unitNumber: String(floor * 100 + (i % 8) + 1),
      scope: pick(turnScopes, rng),
      budget,
      actual,
      status,
      startDate,
      completeDate,
      vendor: pick(vendors, rng),
    };
  });

  const exteriorCategories = [
    { cat: "Roofing",       desc: "Partial roof replacement — Sections B & C" },
    { cat: "Parking",       desc: "Crack seal and re-stripe parking lot" },
    { cat: "Landscaping",   desc: "Remove dead trees, reseed common area turf" },
    { cat: "Fencing",       desc: "Replace perimeter wood fence — east side" },
    { cat: "Signage",       desc: "New monument sign and building numbers" },
    { cat: "Paint",         desc: "Repaint building exterior — two coats" },
    { cat: "Gutters",       desc: "Clean, repair, and reseal all gutters" },
  ];

  const extCount = randBetween(3, 6, rng);
  const exteriorItems: ExteriorItem[] = exteriorCategories.slice(0, extCount).map((e, i) => {
    const status = pick(statuses, rng);
    const budget = randBetween(2_000, 25_000, rng);
    const actual = status === "planned" ? 0 : Math.round(budget * (0.6 + rng() * 0.6));
    return {
      id: `ext_${propertyId}_${i}`,
      category: e.cat,
      description: e.desc,
      budget,
      actual,
      vendor: pick(vendors, rng),
      status,
    };
  });

  const signOffDepts = ["Construction Mgr", "Asset Manager", "Ownership"];
  const signOffNames = ["Mike T.", "Dana R.", "Collin S."];
  const signOffCount = randBetween(1, 3, rng);
  const signOffs: CapExSignOff[] = Array.from({ length: signOffCount }, (_, i) => ({
    id: `so_${propertyId}_${i}`,
    department: signOffDepts[i % signOffDepts.length],
    signerName: signOffNames[i % signOffNames.length],
    signedAt: new Date(Date.now() - randBetween(1, 30, rng) * 86400000).toISOString(),
    notes: i === 0 ? "Phase 1 approved. Proceed with unit turns." : "",
  }));

  const totalBudget = [...unitTurns, ...exteriorItems].reduce((s, i) => s + i.budget, 0);
  const totalSpent = [...unitTurns, ...exteriorItems].reduce((s, i) => s + i.actual, 0);
  const completeCount = [...unitTurns, ...exteriorItems].filter((i) => i.status === "complete").length;
  const totalCount = unitTurns.length + exteriorItems.length;
  const percentComplete = totalCount > 0 ? Math.round((completeCount / totalCount) * 100) : 0;

  return {
    propertyId: prop.id,
    propertyName: prop.name,
    totalBudget,
    totalSpent,
    percentComplete,
    unitTurns,
    exteriorItems,
    signOffs,
  };
}

export interface CapExPropertyRow {
  propertyId: number;
  propertyName: string;
  city: string;
  state: string;
  totalBudget: number;
  totalSpent: number;
  percentComplete: number;
  projectCount: number;
}

export function generateCapExProperties(): CapExPropertyRow[] {
  const properties = generateProperties();
  return properties.map((prop) => {
    const project = generateCapExProject(prop.id);
    const projectCount = project.unitTurns.length + project.exteriorItems.length;
    return {
      propertyId: prop.id,
      propertyName: prop.name,
      city: prop.city,
      state: prop.state,
      totalBudget: project.totalBudget,
      totalSpent: project.totalSpent,
      percentComplete: project.percentComplete,
      projectCount,
    };
  });
}

// ── Settings seed data ─────────────────────────────────────────────────────────

export type UserRole = "SUPER_ADMIN" | "ADMIN" | "ANALYST" | "VIEW_ONLY";
export type UserStatus = "ACTIVE" | "INVITED" | "DISABLED";

export interface SettingsUser {
  [key: string]: unknown;
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  status: UserStatus;
  lastLogin: string | null;
  propertyIds: number[];
}

export interface AlertThresholds {
  noiMissThresholdPct: number;
  minOccupancyPct: number;
  expensePaceThresholdPct: number;
  capexHitThresholdPct: number;
  unitRentBelowMarketPct: number;
  minCollectionsPct: number;
  cashFlowNegativeMonths: number;
}

export interface PropertyGroup {
  id: number;
  name: string;
  description: string;
  propertyIds: number[];
}

export function generateSettingsUsers(): SettingsUser[] {
  return [
    {
      id: 1,
      firstName: "Alex",
      lastName: "Morgan",
      email: "alex.morgan@bpos.io",
      role: "SUPER_ADMIN",
      status: "ACTIVE",
      lastLogin: "2026-05-04T14:22:00Z",
      propertyIds: [1, 2, 3, 4, 5, 6],
    },
    {
      id: 2,
      firstName: "Jordan",
      lastName: "Rivera",
      email: "jordan.rivera@bpos.io",
      role: "ADMIN",
      status: "ACTIVE",
      lastLogin: "2026-05-03T09:10:00Z",
      propertyIds: [1, 2, 3],
    },
    {
      id: 3,
      firstName: "Taylor",
      lastName: "Chen",
      email: "taylor.chen@bpos.io",
      role: "ANALYST",
      status: "ACTIVE",
      lastLogin: "2026-05-02T17:45:00Z",
      propertyIds: [1, 4],
    },
    {
      id: 4,
      firstName: "Sam",
      lastName: "Patel",
      email: "sam.patel@bpos.io",
      role: "ANALYST",
      status: "INVITED",
      lastLogin: null,
      propertyIds: [2, 3],
    },
    {
      id: 5,
      firstName: "Casey",
      lastName: "Williams",
      email: "casey.williams@bpos.io",
      role: "VIEW_ONLY",
      status: "ACTIVE",
      lastLogin: "2026-04-28T11:30:00Z",
      propertyIds: [5, 6],
    },
    {
      id: 6,
      firstName: "Drew",
      lastName: "Thompson",
      email: "drew.thompson@bpos.io",
      role: "VIEW_ONLY",
      status: "DISABLED",
      lastLogin: "2026-03-15T08:00:00Z",
      propertyIds: [],
    },
  ];
}

export function generateAlertThresholds(): AlertThresholds {
  return {
    noiMissThresholdPct: 10,
    minOccupancyPct: 85,
    expensePaceThresholdPct: 110,
    capexHitThresholdPct: 120,
    unitRentBelowMarketPct: 15,
    minCollectionsPct: 90,
    cashFlowNegativeMonths: 2,
  };
}

export function generatePropertyGroups(): PropertyGroup[] {
  return [
    {
      id: 1,
      name: "Class A Portfolio",
      description: "Newer, premium properties with high occupancy targets",
      propertyIds: [1, 3, 5],
    },
    {
      id: 2,
      name: "Texas Market",
      description: "All properties in Austin and Dallas metro areas",
      propertyIds: [1, 2],
    },
    {
      id: 3,
      name: "Southeast Cluster",
      description: "Georgia, Florida, and Tennessee assets",
      propertyIds: [4, 5, 6],
    },
    {
      id: 4,
      name: "Value-Add Targets",
      description: "Properties with active improvement plans",
      propertyIds: [2, 4],
    },
  ];
}
