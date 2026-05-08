// ── Enums ────────────────────────────────────────────────────────────────────
// Mirror these exactly in prisma/schema.prisma

export type UserRole = "ADMIN" | "ANALYST" | "ASSOCIATE" | "VIEWER";

export type DealPhase =
  | "SCREENING"
  | "UNDERWRITING"
  | "DUE_DILIGENCE"
  | "CLOSING"
  | "ASSET_MANAGEMENT"
  | "EXITED"
  | "DEAD";

export type PropertyType =
  | "MULTIFAMILY"
  | "SINGLE_FAMILY"
  | "COMMERCIAL"
  | "MIXED_USE"
  | "INDUSTRIAL"
  | "LAND"
  | "OTHER";

export type DealStatus = "ACTIVE" | "UNDER_CONTRACT" | "CLOSED" | "DEAD";

export type DocumentCategory =
  | "OM"
  | "RENT_ROLL"
  | "FINANCIALS"
  | "INSPECTION"
  | "TITLE"
  | "INSURANCE"
  | "LEGAL"
  | "OTHER";

export type TaskStatus = "TODO" | "IN_PROGRESS" | "DONE" | "BLOCKED";

export type TaskPriority = "LOW" | "MEDIUM" | "HIGH" | "URGENT";

export type ActivityType =
  | "NOTE"
  | "CALL"
  | "EMAIL"
  | "MEETING"
  | "SITE_VISIT"
  | "STATUS_CHANGE"
  | "DOCUMENT_UPLOAD"
  | "SYSTEM";

// ── API Response wrappers ─────────────────────────────────────────────────────

export interface ApiSuccess<T> {
  data: T;
  error: null;
}

export interface ApiError {
  data: null;
  error: {
    message: string;
    code?: string;
    details?: unknown;
  };
}

export type ApiResponse<T> = ApiSuccess<T> | ApiError;

// ── Pagination ────────────────────────────────────────────────────────────────

export interface PaginationParams {
  page: number;
  pageSize: number;
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export function buildPaginatedResult<T>(
  items: T[],
  total: number,
  { page, pageSize }: PaginationParams
): PaginatedResult<T> {
  const totalPages = Math.ceil(total / pageSize);
  return {
    items,
    total,
    page,
    pageSize,
    totalPages,
    hasNextPage: page < totalPages,
    hasPrevPage: page > 1,
  };
}

// ── Sort / Filter helpers ─────────────────────────────────────────────────────

export interface SortParams {
  field: string;
  direction: "asc" | "desc";
}

export interface DateRange {
  from: Date | string;
  to: Date | string;
}

// ── Common entity shapes ──────────────────────────────────────────────────────

export interface BaseEntity {
  id: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

export interface UserSummary {
  id: string;
  name: string | null;
  email: string;
  role: UserRole;
  avatarUrl: string | null;
}

// ── Auth ──────────────────────────────────────────────────────────────────────

export interface AuthSession {
  user: UserSummary;
  accessToken: string;
  expiresAt: number;
}

// ── Dashboard / KPI ───────────────────────────────────────────────────────────

export interface KpiCard {
  label: string;
  value: string | number;
  delta?: number;       // percentage change vs prior period
  deltaLabel?: string;
  trend?: "up" | "down" | "flat";
}
