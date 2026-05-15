

# Business Plan OS (BPOS) — UI/UX Redesign Architecture & Design Document

**Version:** 1.0
**Date:** 2026-05-16
**Stage:** 1 — Architecture & Design
**Status:** Draft for Review

---

## 0. Executive Summary

BPOS suffers from three structural problems: navigation sprawl (10 top-level modules competing for attention), workflow fragmentation (the deal pipeline is split across 3 disconnected pages), and information overload (the dashboard tries to be everything to everyone). The redesign consolidates 10 modules into 5 primary navigation destinations organized around user intent, not database tables. It introduces a unified deal pipeline, a property-centric detail view, and a density-controlled dashboard with progressive disclosure. The design system supports both light and dark modes from the ground up with a finance-grade typography system and a semantic status palette.

---

## 1. Information Architecture & Navigation

### 1.1 Proposed Sidebar Structure (5 Primary Destinations)

```
SIDEBAR
────────────────────────
[Logo / Wordmark]

1. Dashboard          (Home icon)
2. Deals              (Handshake icon)
3. Portfolio          (Building2 icon)
4. Analytics          (BarChart3 icon)
5. Settings           (Settings icon)

────────────────────────
[User avatar + role]
[Theme toggle]
```

### 1.2 Module Mapping — Where the 10 Modules Live Now

| Primary Nav | Contains (Old Modules) | Rationale |
|---|---|---|
| **Dashboard** | Dashboard (redesigned) | Single entry point. Portfolio health, urgent items, cash flow. Not a data dump — a command center. |
| **Deals** | Screening + Underwriting + Diligence + Onboarding | These are phases of one workflow: evaluate a deal, underwrite it, diligence it, onboard the property. Users think "I'm working on a deal," not "I'm in the screening module." Unified pipeline view with phase progression. |
| **Portfolio** | Tracking + PlanLock + CapEx + (Property Detail) | Once a property is onboarded, all ongoing operations live here. Budget vs actuals, business plan approvals, capital expenditure — these are all "managing a property I own." The primary view is a property list; drilling into a property shows a consolidated detail view. |
| **Analytics** | Analytics (redesigned) | Cross-portfolio analysis, comparisons, trend identification. Separated from Dashboard because the intent is different: Dashboard = "what needs attention now," Analytics = "what patterns exist across my portfolio." |
| **Settings** | Settings (expanded) | User management, property groups, alert thresholds, role configuration, integrations. Accessible to ADMIN and SUPERADMIN only. |

### 1.3 Justification for Each Decision

**Why not 6 items with Deals split into Screening and Underwriting?**
Because users reported the pipeline feels "disjointed." The cognitive model is a funnel: deal enters at screening, progresses through underwriting, survives diligence, then onboards. Splitting this into separate nav items forces users to context-switch between what is fundamentally one workflow. A Kanban/pipeline view with drill-down into phases is the correct pattern here.

**Why does Onboarding live under Deals and not Portfolio?**
Onboarding is the transition phase. The property isn't yet "in portfolio" — it's being brought online. Once onboarding completes, the property graduates to Portfolio. This creates a clean lifecycle: Deal Pipeline (acquisition) -> Portfolio (operations).

**Why is Analytics separate from Dashboard?**
Different intent, different frequency. Dashboard is visited daily — "what do I need to act on?" Analytics is visited weekly/monthly — "what trends should inform my strategy?" Merging them creates the density problem BPOS currently has.

### 1.4 Role-Based Navigation Visibility

| Nav Item | SUPERADMIN | ADMIN | ASSET_MANAGER | UNDERWRITER | PROPERTY_MANAGER | READ_ONLY | DASHBOARD | TRACKER |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| Dashboard | Full | Full | Full | Deals-focused | Property-focused | Full (read) | Full (read) | Tracking-focused |
| Deals | Full | Full | Full | Full | Hidden | Read-only | Hidden | Hidden |
| Portfolio | Full | Full | Full | Read-only | Full | Read-only | Hidden | Full |
| Analytics | Full | Full | Full | Deals analytics | Property analytics | Full (read) | Hidden | Variance only |
| Settings | Full | Full | Hidden | Hidden | Hidden | Hidden | Hidden | Hidden |

**Key decisions:**
- PROPERTY_MANAGER never sees Deals. They manage what's already owned.
- UNDERWRITER sees Portfolio as read-only — they need property context for underwriting but don't manage operations.
- DASHBOARD role sees only Dashboard and nothing else — this is for investor-facing or executive read-only access.
- TRACKER role sees Dashboard (tracking-focused), Portfolio, and variance analytics only.

### 1.5 Breadcrumb Strategy

Breadcrumbs follow a consistent pattern: **Primary Nav > Context > Detail > Sub-detail**

Examples:
```
Deals > 1847 Elm St > Underwriting > Loan Scenarios
Portfolio > Oakwood Apartments > CapEx > Unit 204 Turn
Analytics > Occupancy > Property Comparison
Settings > Users > Jane Doe
```

Rules:
- Breadcrumbs always start with the primary nav item (never "Home")
- Maximum depth: 4 levels. If you need 5, the IA is wrong — restructure.
- Each breadcrumb segment is a clickable link back to that level
- On mobile, breadcrumbs collapse to show only the back arrow and current page title
- Breadcrumbs are rendered in a fixed position bar below the top header, above page content

---

## 2. Screen-by-Screen Redesign Rationale

### 2a. Dashboard — "Command Center"

**Problem being solved:** The current dashboard shows every KPI, every chart, and every metric simultaneously. A solo landlord with 3 properties doesn't need the same density as an institutional team with 50. The dashboard needs to surface what matters NOW and let users drill deeper on demand.

**Design Rationale:**
The dashboard is organized into three horizontal bands, each serving a different cognitive need:

**Band 1: Urgent Attention (top, fixed height)**
A single row of 3-5 "attention cards" showing items that need action. These are not KPIs — they are actionable items with deadlines. Examples:
- "3 leases expiring in 30 days" (click to see them)
- "Oakwood Apartments: vacancy at 14% (target: 5%)" (click to property)
- "Deal 1847 Elm awaiting diligence approval" (click to deal)
- "Budget variance alert: Park Place maintenance +22% over plan" (click to tracking)

If nothing needs attention, this band shows a single calm state: "Portfolio on track. No items need attention." This band is role-aware — an UNDERWRITER sees deal-related alerts, a PROPERTY_MANAGER sees operational alerts.

Design: Cards with left color accent border (red = critical, amber = warning, blue = informational). Maximum 5 cards visible; overflow becomes a scrollable row or "View all (12)" link.

**Band 2: Portfolio Health (middle, primary content area)**
A 2x2 grid on desktop, single column on mobile:

| Cell | Content |
|---|---|
| Top-left | **Cash Flow Summary** — Total NOI, monthly trend sparkline (last 12 months), month-over-month delta with directional indicator. Single number + trend, not a full chart. Click to expand or go to Analytics. |
| Top-right | **Occupancy Gauge** — Portfolio-wide occupancy as a large radial gauge or progress ring. Beneath it: count of vacant units and average days-on-market. Click to Analytics > Occupancy. |
| Bottom-left | **Income vs Expense** — Simplified stacked bar (last 6 months). Only two colors: income and expense. Net shown as a line overlay. Click to Analytics > P&L. |
| Bottom-right | **Deal Pipeline Status** — Mini funnel or horizontal segmented bar showing deal count by phase (Screening: 4, Underwriting: 2, Diligence: 1, Onboarding: 1). Click to Deals. Hidden for roles without Deals access; replaced by CapEx summary or Delinquency snapshot. |

**Band 3: Activity Feed (bottom, optional/collapsible)**
A reverse-chronological feed of recent activity across the portfolio: lease signed, deal moved to next phase, business plan approved, maintenance request closed. Each item links to the relevant entity. This provides ambient awareness without requiring the user to poll each module.

Limited to last 20 items. Filterable by type (deals, operations, approvals).

**Density Control Strategy:**
- Default view: Band 1 + Band 2 only. Band 3 is collapsed behind a "Recent Activity" toggle.
- Power users can pin additional metric cards from Analytics to Band 2 (maximum 6 cards). This is stored per-user in preferences.
- Solo landlords with 1-3 properties see a simplified Band 2: just NOI and Occupancy side-by-side, no 2x2 grid.

**Wireframe-Level Layout:**
```
┌─────────────────────────────────────────────────────┐
│ [Sidebar]  │  DASHBOARD                    [Date range picker] │
│            │─────────────────────────────────────────│
│            │ ⚠ 3 leases expiring │ ⚠ Vacancy alert │ ℹ Deal awaiting │
│            │─────────────────────────────────────────│
│            │ ┌─── Cash Flow ───┐ ┌─── Occupancy ──┐ │
│            │ │ $142,300 NOI    │ │    94.2%        │ │
│            │ │ ▁▂▃▄▅▆▇ +3.2%  │ │   [ring gauge]  │ │
│            │ └─────────────────┘ └─────────────────┘ │
│            │ ┌─ Income/Expense ┐ ┌─ Deal Pipeline ─┐ │
│            │ │ [stacked bars]  │ │ [funnel/bar]    │ │
│            │ └─────────────────┘ └─────────────────┘ │
│            │ ▼ Recent Activity (collapsed)           │
└─────────────────────────────────────────────────────┘
```

---

### 2b. Deals — "Unified Pipeline"

**Problem being solved:** Screening, Underwriting, and Diligence are currently three separate pages with no visual connection. Users lose context when moving between them. There's no way to see the pipeline at a glance.

**Design Rationale:**

The Deals section has two views: **Pipeline View** (default) and **Deal Detail View** (drill-down).

**Pipeline View:**
A horizontal Kanban board with 4 columns representing deal phases:

```
SCREENING → UNDERWRITING → DILIGENCE → ONBOARDING
```

Each column shows deal cards sorted by recency. A deal card shows:
- Property name/address
- Key metric for that phase (screening score, projected IRR, diligence completion %, onboarding progress %)
- Days in current phase
- Assigned team member avatar
- Status indicator (on track / at risk / blocked)

Deals can be dragged between columns (for roles with permission). Moving a deal triggers a confirmation dialog explaining what happens (e.g., "Moving to Underwriting will create an underwriting worksheet and notify the assigned underwriter").

Above the Kanban board: a summary bar showing total deals by phase, average days-per-phase, and conversion rate between phases. This is the "pipeline health" view that the current system completely lacks.

**Alternative list view:** A toggle switches from Kanban to a sortable table view for users who prefer density over visual pipeline. The table shows all deals with columns for phase, address, key metric, days-in-phase, assignee, and status. Filterable by phase, assignee, status.

**Deal Detail View:**
When a user clicks into a deal, they see a single page with a **horizontal stepper** at the top showing the 4 phases. The current phase is highlighted; completed phases show checkmarks; future phases are grayed out.

```
[✓ Screening] ──── [● Underwriting] ──── [○ Diligence] ──── [○ Onboarding]
```

Below the stepper, the content area shows the current phase's workspace:

- **Screening phase:** Criteria evaluation form, scoring matrix, go/no-go recommendation, comparable deals sidebar.
- **Underwriting phase:** Tabbed workspace with Assumptions, Returns Analysis, Proforma, Loan Scenarios. Each tab is a focused workspace, not a wall of numbers.
- **Diligence phase:** Checklist with completion tracking, document upload areas, risk flag panel, third-party report status.
- **Onboarding phase:** Go-live checklist, system configuration steps, team assignment, property setup verification.

Critical design choice: Users can click on ANY phase in the stepper to view that phase's data, even if the deal hasn't reached it yet (data will be empty) or has passed it (data is read-only for completed phases). This lets underwriters reference screening notes without leaving the deal, and asset managers can review the full deal history from onboarding.

**Right sidebar (collapsible):** Deal summary card that persists across all phases — property photo/map, address, acquisition price, unit count, key metrics. This provides persistent context as the user works through phases.

**Wireframe-Level Layout:**
```
┌─────────────────────────────────────────────────────────────┐
│ [Sidebar]  │  DEALS                    [+ New Deal] [List/Board toggle] │
│            │─────────────────────────────────────────────────│
│            │ Pipeline: 8 deals │ Avg 14 days/phase │ 62% conversion  │
│            │─────────────────────────────────────────────────│
│            │ SCREENING (3)  │ UNDERWRITING (2) │ DILIGENCE (2) │ ONBOARDING (1) │
│            │ ┌──────────┐   │ ┌──────────┐     │ ┌──────────┐  │ ┌──────────┐    │
│            │ │ 1847 Elm │   │ │ Park Pl  │     │ │ Oak Ave  │  │ │ Maple Dr │    │
│            │ │ Score: 82│   │ │ IRR: 18% │     │ │ 67% done │  │ │ 80% done │    │
│            │ │ 3 days   │   │ │ 8 days   │     │ │ 12 days  │  │ │ 5 days   │    │
│            │ └──────────┘   │ └──────────┘     │ └──────────┘  │ └──────────┘    │
│            │ ┌──────────┐   │ ┌──────────┐     │ ┌──────────┐  │                 │
│            │ │ 220 Main │   │ │ River Rd │     │ │ 5th & K  │  │                 │
│            │ └──────────┘   │ └──────────┘     │ └──────────┘  │                 │
└─────────────────────────────────────────────────────────────┘
```

---

### 2c. Property Detail — "Single Source of Truth"

**Problem being solved:** Property-level information is currently scattered across Tracking, PlanLock, CapEx, and partially in Dashboard. A property manager who wants to understand the full picture of a property must visit 4 different pages. This is the most impactful consolidation in the redesign.

**Design Rationale:**

The Portfolio section has two levels: **Property List** and **Property Detail**.

**Property List:**
A card grid (default) or table view (toggle) showing all properties. Each card shows: property photo, name, unit count, occupancy %, NOI, and a status chip (on track / needs attention / critical). Filterable by property group, status, and manager. Sortable by any metric.

**Property Detail:**
A tabbed interface within a single property context. The property header is persistent (property name, address, photo, unit count, key metrics) and the tabs below switch content areas:

| Tab | Content (Old Module) | What It Shows |
|---|---|---|
| **Overview** | New | Property snapshot: occupancy, NOI, rent roll summary, recent activity, upcoming events (lease expirations, scheduled maintenance). This is the property-level equivalent of the dashboard. |
| **Financials** | Tracking | Budget vs actuals, variance analysis, monthly P&L for this property. Variance alerts inline with explanations. |
| **Business Plan** | PlanLock | Annual plan gates, departmental approvals, amendment history. Visual progress bar for plan completion. Approval workflow with role-based actions. |
| **CapEx** | CapEx | Unit turns, exterior items, photo gallery, sign-offs. Timeline view of CapEx projects. Budget tracking per project. |
| **Onboarding** | Onboarding (if active) | Only visible if the property is still in onboarding phase. Disappears (or becomes read-only archive) once complete. |

**Critical architectural decision:** The tab selection is persisted in the URL (`/portfolio/oakwood-apartments/financials`). This means tabs are deep-linkable, bookmarkable, and work with browser back/forward. Tabs do NOT use client-side-only state.

**Wireframe-Level Layout:**
```
┌────────────────────────────────────────────────────────────┐
│ [Sidebar]  │  Portfolio > Oakwood Apartments                        │
│            │────────────────────────────────────────────────│
│            │ [Photo] Oakwood Apartments    24 units │ 94% occ │ $12,400 NOI │
│            │ 1200 Oak Street, Austin TX                              │
│            │────────────────────────────────────────────────│
│            │ [Overview] [Financials] [Business Plan] [CapEx]         │
│            │────────────────────────────────────────────────│
│            │                                                          │
│            │   (Tab content area — full width below tabs)             │
│            │                                                          │
└────────────────────────────────────────────────────────────┘
```

---

### 2d. Analytics — "Insight Engine"

**Problem being solved:** Analytics data exists but isn't actionable. Users can see charts but can't answer "so what?" The current analytics page is a collection of charts without narrative or recommended actions.

**Design Rationale:**

Analytics is organized into **four analysis views** accessed via horizontal tabs at the top of the Analytics page:

| Tab | Focus |
|---|---|
| **Financial** | P&L, NOI trends, income/expense breakdown, cash-on-cash return |
| **Occupancy** | Vacancy rates, lease expiration calendar, days-on-market, turnover rate |
| **Comparisons** | Property-vs-property performance, benchmark against plan |
| **Delinquency** | Aging reports, collection rates, at-risk tenants |

**Making data actionable — the "Insight Card" pattern:**
Every chart or data visualization is accompanied by an automatically generated insight card below it. The insight card contains:
1. **What changed:** "Occupancy dropped 2.3% month-over-month"
2. **Why it matters:** "This is the largest monthly decline in 12 months"
3. **Suggested action:** "Review 4 expiring leases at Oakwood Apartments" (clickable link)

These insight cards are computed from the data — not AI-generated prose, but rule-based pattern detection: threshold breaches, trend reversals, outlier identification, plan variance exceedances. This is deterministic and auditable.

**Interactivity:**
- All charts have a persistent **property filter** and **date range picker** at the top. Changing either re-renders all charts on the current tab.
- Charts support click-to-drill: clicking a bar segment for "Oakwood Apartments" navigates to that property's Financial tab in Portfolio.
- Comparison tab has a **property selector** that lets users pick 2-5 properties to compare side-by-side on any metric.

**Export:** Every chart and table has a discrete export icon (CSV for tables, PNG for charts). A "Download Report" button exports the current tab as a formatted PDF with all visible charts and insight cards.

**Wireframe-Level Layout:**
```
┌────────────────────────────────────────────────────────────┐
│ [Sidebar]  │  ANALYTICS          [Property filter ▾] [Date range ▾]  │
│            │────────────────────────────────────────────────│
│            │ [Financial] [Occupancy] [Comparisons] [Delinquency]     │
│            │────────────────────────────────────────────────│
│            │ ┌──────── P&L Summary ────────┐ ┌─── NOI Trend ──────┐ │
│            │ │  Revenue: $284K             │ │  [line chart]      │ │
│            │ │  Expenses: $141K            │ │                    │ │
│            │ │  NOI: $143K (+4.2%)         │ │                    │ │
│            │ └────────────────────────────┘ └────────────────────┘ │
│            │ ┌─ Insight ──────────────────────────────────────────┐ │
│            │ │ ▲ NOI increased 4.2% — highest quarterly growth   │ │
│            │ │   in 2 years. Driven by rent increases at 3       │ │
│            │ │   properties. [View details →]                    │ │
│            │ └───────────────────────────────────────────────────┘ │
│            │ ┌──── Income/Expense Breakdown ─────────────────────┐ │
│            │ │  [horizontal stacked bar chart by category]       │ │
│            │ └───────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────┘
```

---

### 2e. Settings & Admin — "Control Plane"

**Problem being solved:** Settings is currently a flat page mixing user management with alert configuration with property groups. It needs hierarchical organization and should feel like a proper admin panel, not an afterthought.

**Design Rationale:**

Settings uses a **left sub-navigation within the content area** (not the main sidebar). The main sidebar still shows "Settings" as the active item, but the content area has its own nav:

```
Settings Sub-Nav:
├── General (org name, branding, timezone)
├── Users & Roles (invite, manage, role assignment)
├── Properties (property groups, property metadata)
├── Alerts (threshold configuration, notification channels)
├── Integrations (API keys, connected services)
└── Billing (plan, usage — if applicable)
```

**Users & Roles** is the most complex section:
- User table with search, role filter, and status filter (active/invited/deactivated)
- Click a user to see their profile: role, assigned properties, activity log, permissions summary
- Role editor: for SUPERADMIN, ability to customize what each role can access (building on the visibility matrix from section 1.4)
- Invite flow: email input, role selector, property assignment (multi-select)

**Alerts:**
- Organized by category: Financial (variance thresholds), Occupancy (vacancy triggers), Delinquency (aging thresholds), Deal Pipeline (days-in-phase limits)
- Each alert shows: condition, threshold, notification method (in-app, email, both), recipients
- Toggle to enable/disable individual alerts without deleting configuration

**Properties:**
- Property group management: create groups (e.g., "Austin Portfolio", "2024 Acquisitions"), assign properties to groups
- Groups are used for filtering throughout the app (dashboard, analytics, portfolio)
- Property metadata editor: update photos, address, unit count, year acquired

**Wireframe-Level Layout:**
```
┌────────────────────────────────────────────────────────────────┐
│ [Sidebar]  │  SETTINGS                                                 │
│            │────────────────────────────────────────────────────│
│            │ ┌─────────┐ ┌─────────────────────────────────────┐│
│            │ │ General │ │                                     ││
│            │ │ Users   │ │  Users & Roles                      ││
│            │ │ Props   │ │  ┌──────────────────────────────┐   ││
│            │ │ Alerts  │ │  │ [Search] [Role ▾] [Status ▾] │   ││
│            │ │ Integr  │ │  │ ┌─ Name ──── Role ─── Status─┤   ││
│            │ │ Billing │ │  │ │ Jane Doe   Admin    Active  │   ││
│            │ │         │ │  │ │ John S.    PM       Active  │   ││
│            │ │         │ │  │ │ Sara K.    UW       Invited │   ││
│            │ └─────────┘ │  └──────────────────────────────┘   ││
│            │             └─────────────────────────────────────┘│
└────────────────────────────────────────────────────────────────┘
```

---

## 3. Design System Architecture

### 3.1 Color Palette

The palette is designed around **semantic meaning** rather than aesthetic preference. Every color has a defined role.

**Primary Brand**

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `primary-50` | `#EEF2FF` | `#1E1B4B` | Tinted backgrounds |
| `primary-100` | `#E0E7FF` | `#312E81` | Hover states on tinted bg |
| `primary-500` | `#6366F1` | `#818CF8` | Primary buttons, links, active indicators |
| `primary-600` | `#4F46E5` | `#6366F1` | Primary button hover |
| `primary-700` | `#4338CA` | `#4F46E5` | Pressed states |
| `primary-900` | `#312E81` | `#E0E7FF` | Primary text on brand surfaces |

Rationale: Indigo as primary. It reads as professional and modern without being generic blue. It has excellent contrast range across both modes. Indigo is the color of Linear, Vercel, and modern SaaS — it communicates "we're a serious tool, not a legacy enterprise app."

**Neutral Scale**

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `neutral-0` | `#FFFFFF` | `#09090B` | Page background |
| `neutral-50` | `#FAFAFA` | `#18181B` | Card backgrounds, raised surfaces |
| `neutral-100` | `#F4F4F5` | `#27272A` | Secondary backgrounds, input fields |
| `neutral-200` | `#E4E4E7` | `#3F3F46` | Borders, dividers |
| `neutral-300` | `#D4D4D8` | `#52525B` | Disabled states, secondary borders |
| `neutral-500` | `#71717A` | `#A1A1AA` | Placeholder text, tertiary text |
| `neutral-700` | `#3F3F46` | `#D4D4D8` | Secondary text |
| `neutral-900` | `#18181B` | `#FAFAFA` | Primary text |
| `neutral-950` | `#09090B` | `#FFFFFF` | Headings, emphasis text |

Rationale: Zinc-based neutrals (not pure gray). Zinc has a subtle warm undertone that prevents the "sterile spreadsheet" feel while remaining professional. This is the same neutral family used by shadcn/ui defaults, ensuring compatibility.

**Semantic Status Colors**

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `success-500` | `#22C55E` | `#4ADE80` | Positive metrics, approvals, on-track status |
| `success-50` | `#F0FDF4` | `#052E16` | Success backgrounds |
| `warning-500` | `#F59E0B` | `#FBBF24` | Attention needed, approaching thresholds |
| `warning-50` | `#FFFBEB` | `#422006` | Warning backgrounds |
| `danger-500` | `#EF4444` | `#F87171` | Critical alerts, negative variance, overdue |
| `danger-50` | `#FEF2F2` | `#450A0A` | Danger backgrounds |
| `info-500` | `#3B82F6` | `#60A5FA` | Informational, neutral status updates |
| `info-50` | `#EFF6FF` | `#172554` | Info backgrounds |

**Deal Phase Colors (unique, not reusing semantic colors):**

| Phase | Color | Rationale |
|---|---|---|
| Screening | `#8B5CF6` (violet) | Early stage, exploratory |
| Underwriting | `#F59E0B` (amber) | Active analysis, "under the microscope" |
| Diligence | `#3B82F6` (blue) | Verification, trust-building |
| Onboarding | `#22C55E` (green) | Near completion, positive momentum |

### 3.2 Typography Scale

**Font Pairing: Inter + IBM Plex Mono**

Rationale for replacing DM Sans + Playfair Display:
- **DM Sans** is adequate but lacks the tabular number support needed for financial data. Inter has native tabular figures (`font-variant-numeric: tabular-nums`), meaning columns of numbers align perfectly without monospace hacks.
- **Playfair Display** is a serif display face that reads "luxury brand" more than "operational tool." It creates tonal dissonance with a data-heavy finance platform. Removing it in favor of Inter for everything creates consistency.
- **IBM Plex Mono** is used exclusively for numerical data in tables, financial figures, and code-like identifiers (property IDs, deal numbers). It's highly legible at small sizes and pairs cleanly with Inter.

| Token | Size | Weight | Line Height | Tracking | Usage |
|---|---|---|---|---|---|
| `heading-xl` | 30px / 1.875rem | 700 | 1.2 | -0.025em | Page titles (Dashboard, Deals, etc.) |
| `heading-lg` | 24px / 1.5rem | 600 | 1.25 | -0.02em | Section headers |
| `heading-md` | 20px / 1.25rem | 600 | 1.3 | -0.015em | Card titles, modal headers |
| `heading-sm` | 16px / 1rem | 600 | 1.4 | -0.01em | Sub-section headers, label emphasis |
| `body-lg` | 16px / 1rem | 400 | 1.6 | 0 | Primary body text, descriptions |
| `body-md` | 14px / 0.875rem | 400 | 1.5 | 0 | Secondary body text, table cells |
| `body-sm` | 12px / 0.75rem | 400 | 1.5 | 0.01em | Captions, timestamps, metadata |
| `label` | 12px / 0.75rem | 500 | 1 | 0.05em | Form labels, uppercase tags |
| `data-lg` | 28px / 1.75rem | 600 | 1 | -0.02em | Hero metrics (NOI, occupancy %) — IBM Plex Mono |
| `data-md` | 16px / 1rem | 500 | 1.4 | 0 | Table numbers, inline metrics — IBM Plex Mono |
| `data-sm` | 12px / 0.75rem | 400 | 1.4 | 0.01em | Small numeric labels — IBM Plex Mono |

### 3.3 Spacing Scale

Based on a 4px base unit with deliberate steps. Not every multiple of 4 is a token — constraint breeds consistency.

| Token | Value | Usage |
|---|---|---|
| `space-1` | 4px | Inline icon gaps, tight padding |
| `space-2` | 8px | Input internal padding, tight card padding |
| `space-3` | 12px | Between related elements, badge padding |
| `space-4` | 16px | Standard card padding, between form fields |
| `space-5` | 20px | Section gaps within cards |
| `space-6` | 24px | Between cards, section separators |
| `space-8` | 32px | Page section gaps |
| `space-10` | 40px | Major section breaks |
| `space-12` | 48px | Page top/bottom padding |
| `space-16` | 64px | Hero spacing (rarely used) |

### 3.4 Border Radius Scale

| Token | Value | Usage |
|---|---|---|
| `radius-sm` | 6px | Badges, tags, small elements |
| `radius-md` | 8px | Buttons, inputs, dropdowns |
| `radius-lg` | 12px | Cards, modals, popovers |
| `radius-xl` | 16px | Large cards, feature sections |
| `radius-full` | 9999px | Avatars, circular indicators |

Rationale: Moderate radius creates approachability without looking childish. 8px on buttons is the modern SaaS standard (Linear, Vercel, Stripe all use 6-8px).

### 3.5 Shadow Scale

| Token | Light Mode | Dark Mode | Usage |
|---|---|---|---|
| `shadow-xs` | `0 1px 2px rgba(0,0,0,0.05)` | `0 1px 2px rgba(0,0,0,0.3)` | Subtle lift for inputs |
| `shadow-sm` | `0 1px 3px rgba(0,0,0,0.1), 0 1px 2px rgba(0,0,0,0.06)` | `0 1px 3px rgba(0,0,0,0.4)` | Cards, raised surfaces |
| `shadow-md` | `0 4px 6px rgba(0,0,0,0.07), 0 2px 4px rgba(0,0,0,0.06)` | `0 4px 6px rgba(0,0,0,0.5)` | Dropdowns, popovers |
| `shadow-lg` | `0 10px 15px rgba(0,0,0,0.1), 0 4px 6px rgba(0,0,0,0.05)` | `0 10px 15px rgba(0,0,0,0.6)` | Modals, dialog overlays |

Dark mode design decision: In dark mode, shadows are less visible. Elevation is instead communicated through **surface brightness** — higher surfaces use lighter background colors (`neutral-50` above `neutral-0`). Shadows in dark mode are deeper and more diffuse to provide minimal edge definition.

### 3.6 Component Patterns

**Buttons:**

| Variant | Appearance | Usage |
|---|---|---|
| Primary | Filled `primary-500` bg, white text | Primary actions: Save, Submit, Create Deal |
| Secondary | `neutral-100` bg, `neutral-900` text | Secondary actions: Cancel, Export |
| Ghost | Transparent bg, `neutral-700` text | Tertiary: inline actions, toolbar items |
| Danger | Filled `danger-500` bg, white text | Destructive: Delete, Remove |
| Icon-only | Ghost with icon, no text | Toolbar actions, compact controls |

Sizes: `sm` (32px height), `md` (36px height), `lg` (40px height). Default is `md`.

**Inputs:**
- Height: 36px (consistent with `md` buttons so they align in rows)
- Border: 1px `neutral-200`, focus ring: 2px `primary-500` with 2px offset
- Background: `neutral-0` in light, `neutral-100` in dark
- Labels above inputs, never floating labels (floating labels are hostile to autofill, screen readers, and users who return to a filled form)

**Cards:**
- Background: `neutral-50` (light) / `neutral-50` (dark — yes, same token, different value)
- Border: 1px `neutral-200`
- Padding: `space-4` (16px) for compact cards, `space-6` (24px) for content cards
- Border-radius: `radius-lg` (12px)
- No shadow by default; shadow-sm on hover if the card is interactive

**Tables:**
- Alternating row striping: subtle `neutral-50` / `neutral-0` alternation
- Header row: `neutral-100` bg, `label` typography (12px, 500 weight, uppercase, tracked)
- Numeric columns: right-aligned, `data-md` typography (IBM Plex Mono)
- Row hover: `primary-50` background
- Sticky header on scroll
- Horizontal scroll with frozen first column on narrow viewports

**Modals:**
- Overlay: `rgba(0,0,0,0.5)` (light) / `rgba(0,0,0,0.7)` (dark)
- Modal card: `radius-xl`, `shadow-lg`, max-width 560px for standard dialogs, 800px for complex forms
- Close button: top-right, icon-only ghost button
- Actions: right-aligned, primary on right, secondary (Cancel) on left

**Empty States:**
- Centered illustration (simple line art, monochrome matching `neutral-300`)
- Heading: `heading-md`, e.g., "No deals yet"
- Description: `body-md`, `neutral-500`, e.g., "Create your first deal to start building your pipeline"
- CTA: Primary button, e.g., "Create Deal"

**Status Badges:**

| Category | States | Colors |
|---|---|---|
| Deal Phase | Screening, Underwriting, Diligence, Onboarding | Violet, Amber, Blue, Green (deal phase palette) |
| Alert Severity | Critical, Warning, Info | Danger, Warning, Info |
| Approval State | Pending, Approved, Rejected, Amendment | Amber, Green, Red, Blue |
| Property Status | On Track, Needs Attention, Critical | Green, Amber, Red |
| Task Status | Not Started, In Progress, Complete, Blocked | Neutral-300, Blue, Green, Red |

Badge anatomy: Pill shape (`radius-full`), semantic-50 background, semantic-700 text, `body-sm` typography, `space-1` vertical padding, `space-2` horizontal padding.

**Data Visualizations (Recharts):**
- Chart container: no border, no card wrapper — charts live inside content sections
- Color scheme: Use the primary indigo as the dominant data color, then rotate through a predetermined 6-color palette for multi-series: Indigo, Emerald, Amber, Rose, Cyan, Violet
- Grid lines: `neutral-200`, dashed, low opacity (0.5)
- Axis labels: `body-sm`, `neutral-500`
- Tooltips: `neutral-900` bg, white text, `radius-md`, `shadow-md`
- Always include a legend if more than one series is present

---

## 4. Interaction & Micro-interaction Patterns

### 4.1 Loading States

**Page-level loading:** Skeleton screens, never spinners. Skeletons match the layout shape of the actual content so the page doesn't "jump" when data arrives.

Skeleton rules:
- Background: `neutral-100` with a shimmer animation (subtle left-to-right gradient sweep)
- Skeleton shapes match content: rectangles for text lines, circles for avatars, rounded rectangles for cards
- Stagger appearance: skeletons appear in 50ms increments top-to-bottom to suggest progressive loading
- Duration: shimmer animation is 1.5s, ease-in-out, infinite loop

**Component-level loading:** For actions that take 200ms-2s (save, submit, move deal), the button shows an inline spinner replacing the button text. Button remains disabled during loading. Width is fixed to prevent layout shift.

**Data refresh:** When chart data is refreshing, overlay a semi-transparent `neutral-0` layer at 60% opacity over the chart area with a subtle pulse animation. Never remove the old data before new data arrives — avoid empty flashes.

### 4.2 View Transitions (Framer Motion)

**Page transitions:**
- Content area cross-fades with a 200ms duration, ease-out timing
- No slide animations for page changes — slides imply spatial relationships that don't exist between Dashboard and Deals
- Exception: within Deal Detail, switching between phase tabs uses a horizontal slide (150ms) to reinforce the left-to-right pipeline mental model

**Card/list animations:**
- Items entering a list: fade-in + translateY(8px -> 0), 150ms, stagger 30ms between items
- Items leaving a list (e.g., deal moved to next phase): fade-out + scale(1 -> 0.95), 150ms
- Reorder animations: layout animation with 200ms spring transition

**Modal animations:**
- Enter: overlay fades in (150ms), modal scales from 0.95 to 1.0 + fades in (200ms, spring)
- Exit: modal fades out (150ms), overlay fades out (150ms, 50ms delay)

**Sidebar collapse:**
- Width animates from 240px to 64px over 200ms, ease-out
- Labels fade out at 100ms, icons remain
- Content area width adjusts via CSS transition (no JS layout recalculation)

### 4.3 Hover & Focus States

**Hover:**
- Interactive elements: background color shifts to the next lighter/darker neutral step, 100ms transition
- Cards: if clickable, subtle shadow increase (shadow-xs to shadow-sm), 150ms
- Table rows: background to `primary-50`, 100ms
- Links: underline appears (using `text-decoration-color` transition from transparent to `primary-500`, 100ms)
- No hover effects on touch devices (use `@media (hover: hover)`)

**Focus:**
- All interactive elements: 2px `primary-500` outline with 2px offset, replaces native browser outline
- Focus-visible only (`:focus-visible`) — no focus ring on click, only on keyboard navigation
- Tab order follows visual order, top-to-bottom, left-to-right within each section
- Skip-to-content link appears on first Tab press

### 4.4 Feedback Patterns

**Toast notifications:**
- Position: bottom-right, stacked upward, max 3 visible
- Anatomy: icon (status-colored) + message + optional action link + dismiss X
- Duration: 5s for informational, persistent for errors (manual dismiss only)
- Enter: slide in from right + fade, 200ms
- Exit: fade out, 150ms
- Use Sonner (already standard in shadcn/ui ecosystem)

**Inline validation:**
- Trigger: on blur for initial validation, on change after first error (not on every keystroke)
- Error message appears below the input with a 100ms fade-in, red text, `body-sm`
- Input border changes to `danger-500`
- Success state: green checkmark icon inside the input on the right side (only for fields that benefit from it, like email format)

**Confirmation dialogs:**
- Used for: destructive actions (delete), irreversible state changes (move deal backward in pipeline), bulk operations
- NOT used for: moving deals forward (this is expected and positive), saving data, creating records
- Dialog contains: clear description of what will happen, any side effects, primary action button in `danger` variant for destructive actions

**Optimistic updates:**
- Deal card moves immediately on drag (Kanban), with a background save. If save fails, card animates back to original position + error toast.
- Form saves show success toast immediately, rollback on failure.
- Activity feed items appear immediately when user performs an action.

### 4.5 Progressive Disclosure Strategy

The system uses three levels of information density:

**Level 1 — Summary (always visible):**
The minimum information needed to make a decision about whether to go deeper. KPI numbers, status indicators, one-line descriptions. This is what fills cards, table rows, and dashboard bands.

**Level 2 — Detail (one click away):**
Full context for a specific entity. Property detail tabs, deal phase workspace, analytics drill-down. Accessed by clicking into a card, row, or link.

**Level 3 — Deep dive (explicit user action):**
Exhaustive data available on request. "Show all transactions" expandable, "View full audit log" link, "Advanced filters" collapsible panel, "Export raw data" button. These are hidden behind toggles, expandable sections, or navigational links.

Specific progressive disclosure patterns:
- **Dashboard attention cards:** Show max 5; overflow is "View all (12)" button leading to a filtered view
- **Property card metrics:** Show 3 key metrics on card; full metrics on property detail
- **Analytics charts:** Show default view (last 12 months, all properties); "Customize" button opens filter panel
- **Deal underwriting:** Show summary returns (IRR, CoC, MOIC) at top; full assumptions and proforma in scrollable tabs below
- **Tables:** Show 10 rows by default; "Show more" pagination. Never load 500 rows into the DOM.
- **Form sections:** Complex forms (underwriting assumptions) use accordion sections. Only the first section is open by default.

---

## 5. Responsive Strategy

### 5.1 Breakpoints

| Token | Width | Tailwind | Target |
|---|---|---|---|
| `mobile` | < 640px | `sm:` | Phones (portrait) |
| `tablet` | 640px - 1023px | `md:` | Tablets, small laptops |
| `desktop` | 1024px - 1439px | `lg:` | Standard laptops |
| `wide` | >= 1440px | `xl:` | External monitors, wide screens |

### 5.2 Navigation on Mobile

**Mobile (<640px):**
- Sidebar collapses entirely into an off-canvas drawer, triggered by a hamburger icon in the top-left of a fixed header bar
- Header bar: hamburger, app logo (centered), user avatar (right)
- Drawer slides in from the left with overlay, contains the same 5 nav items as vertical buttons
- Breadcrumbs collapse to a single back arrow + current page title

**Tablet (640px-1023px):**
- Sidebar in collapsed mode (64px) by default, showing only icons
- Can be expanded to full 240px via a toggle button
- Content area uses single-column layout (no 2x2 grids)

**Desktop and above:**
- Sidebar fully expanded (240px) by default
- Can be collapsed to 64px via toggle
- Content area has full multi-column layouts

### 5.3 Feature Availability by Viewport

| Feature | Mobile | Tablet | Desktop |
|---|---|---|---|
| Dashboard — Attention cards | Single column, scrollable | Single column | Horizontal row |
| Dashboard — Health grid | Single column, stacked | 2x1 | 2x2 |
| Deals — Kanban board | Horizontal scroll, one column visible at a time | 2 columns visible | All 4 columns |
| Deals — List view | Full support | Full support | Full support |
| Property Detail — Tabs | Horizontal scroll tabs | Full tabs | Full tabs |
| Analytics — Charts | Full width, stacked vertically | Side-by-side where possible | Full layout |
| Analytics — Comparison | Max 2 properties | Max 3 properties | Max 5 properties |
| Settings — Sub-nav | Collapses to dropdown selector | Left nav | Left nav |
| Drag-and-drop (Kanban) | Disabled — use action menu instead | Enabled | Enabled |
| Data export | Hidden in overflow menu | Visible | Visible |
| Multi-select bulk actions | Not supported | Supported | Supported |

### 5.4 Touch Targets

- Minimum touch target: 44x44px (WCAG 2.5.5 AAA)
- Table rows on mobile: increase row height from 40px to 48px
- Icon buttons on mobile: increase from 32px to 44px
- Spacing between interactive elements: minimum 8px gap
- Swipe gestures: none. Swipe is unreliable and undiscoverable. All actions use explicit buttons/menus.

---

## 6. Accessibility

### 6.1 WCAG AA Requirements

This is the compliance target. AAA is aspirational for specific elements but not required across the board.

**Color Contrast:**
- Normal text: minimum 4.5:1 contrast ratio against background
- Large text (18px+ or 14px+ bold): minimum 3:1
- UI components and graphical objects: minimum 3:1
- Both light and dark mode palettes have been selected to meet these ratios. The token system pairs each text token with its intended background token and the contrast ratio is validated at design-system level, not page-by-page.

Specific guidance:
- `neutral-900` on `neutral-0` = ~17:1 (both modes). Exceeds requirement.
- `neutral-500` on `neutral-0` = ~5.1:1 (light), ~4.9:1 (dark). Meets AA for normal text. Dark mode is borderline — during implementation, validate and adjust if needed.
- `primary-500` on `neutral-0` = ~4.6:1 (light). Meets AA for normal text.
- Status colors on their -50 backgrounds: all validated to exceed 4.5:1.

**Non-color information:**
- Status is never communicated by color alone. Every status badge includes text. Every chart data point is distinguishable by shape or pattern in addition to color.
- Error states on inputs: red border + error icon + error text message.

### 6.2 Keyboard Navigation

**Global patterns:**
- `Tab` / `Shift+Tab`: move between interactive elements in DOM order
- `Enter` or `Space`: activate buttons, links, and toggles
- `Escape`: close modals, dropdowns, and popovers; deselect current selection
- `Arrow keys`: navigate within composite widgets (tabs, menus, radio groups, Kanban columns)

**Component-specific:**
- **Sidebar navigation:** Arrow Up/Down to move between items, Enter to navigate, `[` as keyboard shortcut to toggle sidebar collapse
- **Tab bars:** Arrow Left/Right to switch tabs, Enter to activate (using `tablist` / `tab` / `tabpanel` roles)
- **Kanban board:** Arrow keys to move between cards within a column, `Ctrl+Arrow` to move a card between columns (equivalent to drag-and-drop)
- **Data tables:** Arrow keys for cell navigation when the table has focus, `Enter` to activate a row action, `Ctrl+A` to select all rows
- **Modals:** Focus is trapped inside the modal. Tab cycles through interactive elements. Escape closes. Focus returns to the trigger element on close.
- **Date range picker:** Full keyboard support via Radix UI Calendar primitive

**Skip navigation:** First focusable element on the page is a skip link ("Skip to main content") that jumps focus past the sidebar into the content area.

### 6.3 ARIA Patterns

| Component | ARIA Pattern |
|---|---|
| Sidebar | `nav` landmark, `aria-current="page"` on active item |
| Tabs | `role="tablist"`, `role="tab"`, `role="tabpanel"`, `aria-selected` |
| Kanban columns | `role="list"`, cards as `role="listitem"`, column headers as group labels |
| Data tables | `role="table"` (or native `<table>`), `aria-sort` on sortable columns, `aria-label` for action buttons |
| Modals | `role="dialog"`, `aria-modal="true"`, `aria-labelledby` pointing to title |
| Toast notifications | `role="status"`, `aria-live="polite"` for informational, `aria-live="assertive"` for errors |
| Status badges | `aria-label` providing the full status text (not just the displayed abbreviation) |
| Charts | `aria-label` on chart container describing the data, hidden data table as screen-reader fallback |
| Loading skeletons | `aria-busy="true"` on the parent container, `aria-hidden="true"` on skeleton elements |
| Progress bars | `role="progressbar"`, `aria-valuenow`, `aria-valuemin`, `aria-valuemax`, `aria-label` |

### 6.4 Motion & Reduced Motion

All animations respect `prefers-reduced-motion: reduce`. When enabled:
- Page transitions: instant swap, no cross-fade
- Card animations: no translate/scale, instant appear/disappear
- Skeleton shimmer: replaced with static gray background
- Modal: instant appear/disappear
- Sidebar: instant width change

Implementation: wrap all Framer Motion variants in a hook that checks the media query and returns either animated or static variants.

---

## 7. Technical Architecture Decisions

### 7.1 Theme Implementation

Use `next-themes` for theme switching. Themes are controlled via a CSS class on `<html>` (`class="light"` or `class="dark"`). All color tokens are CSS custom properties defined in `:root` (light) and `.dark` (dark), consumed via Tailwind CSS config.

Theme preference is: user explicit choice > system preference > default (light). Stored in `localStorage`. Applied before first paint via a blocking `<script>` in the `<head>` to prevent flash.

### 7.2 URL Structure

```
/                                   → Dashboard
/deals                              → Deal Pipeline (Kanban/List)
/deals/[dealId]                     → Deal Detail (current phase tab)
/deals/[dealId]/screening           → Deal Detail, Screening phase
/deals/[dealId]/underwriting        → Deal Detail, Underwriting phase
/deals/[dealId]/diligence           → Deal Detail, Diligence phase
/deals/[dealId]/onboarding          → Deal Detail, Onboarding phase
/portfolio                          → Property List
/portfolio/[propertyId]             → Property Detail, Overview tab
/portfolio/[propertyId]/financials  → Property Detail, Financials tab
/portfolio/[propertyId]/plan        → Property Detail, Business Plan tab
/portfolio/[propertyId]/capex       → Property Detail, CapEx tab
/analytics                          → Analytics, Financial tab (default)
/analytics/occupancy                → Analytics, Occupancy tab
/analytics/comparisons              → Analytics, Comparisons tab
/analytics/delinquency              → Analytics, Delinquency tab
/settings                           → Settings, General (default)
/settings/users                     → Settings, Users & Roles
/settings/properties                → Settings, Properties
/settings/alerts                    → Settings, Alerts
/settings/integrations              → Settings, Integrations
```

Every meaningful view is a URL. No client-side-only tab state. This is non-negotiable — it enables deep linking, browser back/forward, sharing links with team members, and bookmarking.

### 7.3 State Management Boundaries

| Concern | Approach |
|---|---|
| Server data (properties, deals, users) | Server components + React Server Actions. No client-side global store for server data. |
| UI state (sidebar collapsed, tab selection) | URL for tab selection. `localStorage` for sidebar collapse preference. React state for ephemeral UI. |
| Theme | `next-themes` (localStorage + system preference) |
| Role/permissions | Server-side middleware. Permission checks happen at the layout level, not per-component. |
| Real-time updates | Not in scope for redesign. If needed later, add via SSE or polling, not WebSockets (simpler to deploy). |

### 7.4 Component Organization

```
/components
  /ui          → shadcn/ui primitives (button, input, dialog, etc.)
  /data        → data display (metric-card, data-table, chart-container, status-badge)
  /layout      → structural (sidebar, header, breadcrumbs, page-shell, tab-bar)
  /deals       → deal-specific (pipeline-board, deal-card, phase-stepper, deal-sidebar)
  /portfolio   → property-specific (property-card, property-header, financials-tab)
  /analytics   → analytics-specific (insight-card, chart-with-insight, comparison-grid)
  /settings    → settings-specific (user-table, role-editor, alert-config)
```

---

## 8. Risks and Open Questions

### 8.1 Identified Risks

| Risk | Severity | Mitigation |
|---|---|---|
| Consolidating 10 modules into 5 nav items may confuse existing users | Medium | Ship with a "What's changed" onboarding modal on first login. Old URL patterns redirect to new locations with a toast explaining the move. |
| Kanban drag-and-drop for deals may feel gimmicky if deal progression has business rules | Medium | Drag-and-drop triggers a confirmation dialog showing what business rules will be applied. If rules aren't met, the drop is rejected with a clear explanation. |
| Property Detail page with 4-5 tabs could become a performance bottleneck if all tabs eagerly load | Low | Tabs are lazy-loaded. Each tab is a separate route segment loaded on navigation. Only the active tab's data is fetched. |
| Analytics insight cards (rule-based) may surface obvious or unhelpful observations | Medium | Start with a limited set of high-value rules (threshold breaches, trend reversals). Add a dismiss/feedback mechanism so users can train the system on what they find useful. |
| Dark mode color contrast validation is borderline for some neutral text | Low | Run automated contrast checks during implementation. Budget time for per-token adjustments. |

### 8.2 Open Questions (Requiring Product Decision)

1. **Deal archiving:** When a deal is rejected at screening or abandoned at diligence, where does it go? Recommendation: "Archived Deals" section within Deals, accessible via a filter toggle. Not a separate nav item.

2. **Multi-property operations:** Can a user select multiple properties in Portfolio and perform bulk actions (bulk approve business plans, bulk export financials)? Recommendation: Yes, on desktop only. Multi-select checkboxes on the property list with a floating action bar.

3. **Notification center:** Should there be a global notification bell in the header showing recent alerts across all modules? Recommendation: Yes. A notification popover in the header with grouped notifications. This is distinct from the dashboard attention cards — notifications are event-based ("Jane approved the business plan"), attention cards are state-based ("3 leases expiring").

4. **Customizable dashboard:** How far should dashboard personalization go? Recommendation: Allow pinning/unpinning of Band 2 metric cards from a predefined set. Do not build a full drag-and-drop dashboard builder — that is a product in itself and will delay the redesign by weeks.

5. **Onboarding tab lifecycle:** When a property finishes onboarding, should the Onboarding tab disappear entirely or become a read-only archive? Recommendation: Convert to a collapsed "Onboarding History" section within the Overview tab. Don't hide completed work.

---

## 9. Implementation Sequence

This is the recommended build order, not an estimate of effort. Each phase is independently deployable behind a feature flag.

| Phase | Scope | Depends On |
|---|---|---|
| **Phase 0** | Design system: tokens, theme provider, base components | Nothing |
| **Phase 1** | Layout shell: sidebar, header, breadcrumbs, page skeleton | Phase 0 |
| **Phase 2** | Dashboard redesign: three bands, attention cards, health grid | Phase 1 |
| **Phase 3** | Portfolio: property list + property detail with tabs | Phase 1 |
| **Phase 4** | Deals: pipeline view + deal detail with phase stepper | Phase 1 |
| **Phase 5** | Analytics: tabbed views + insight cards | Phase 1 |
| **Phase 6** | Settings: sub-nav + all sections | Phase 1 |
| **Phase 7** | Polish: animations, responsive refinement, accessibility audit | Phases 2-6 |

Phases 2-6 can be parallelized across developers once Phase 1 is complete. Phase 0 and Phase 1 are sequential and blocking.

---

## 10. What This Document Does Not Cover

- API contract changes (backend is assumed to remain stable; frontend reorganization only)
- Specific Recharts configuration or chart component code
- Exact Framer Motion animation values (those are Stage 2/3 concerns)
- User testing methodology (recommended before Phase 2 begins)
- Migration strategy for existing user data or saved views
- Mobile app (this is a responsive web redesign, not a native app)
- Performance budgets (define during Phase 0 alongside Lighthouse baselines)

---

**End of Architecture & Design Document.**

**Next step:** Your review and decisions on the open questions in Section 8.2. Once those are resolved, I'll proceed to Stage 2 (Frontend Design) with detailed component specifications and visual direction for each screen.