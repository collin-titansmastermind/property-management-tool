/**
 * Shared pagination helpers for API list endpoints.
 *
 * Usage:
 *   const { skip, take, page, limit } = parsePagination(request.nextUrl.searchParams);
 *   const [items, total] = await Promise.all([
 *     db.model.findMany({ where, skip, take, ... }),
 *     db.model.count({ where }),
 *   ]);
 *   return Response.json({ data: items, pagination: buildPaginationMeta(total, page, limit) });
 */

const DEFAULT_LIMIT = 25;
const MAX_LIMIT = 100;

export function parsePagination(searchParams: URLSearchParams) {
  const rawPage = searchParams.get('page');
  const rawLimit = searchParams.get('limit');

  const page = Math.max(1, rawPage ? parseInt(rawPage, 10) || 1 : 1);
  const limit = Math.min(MAX_LIMIT, Math.max(1, rawLimit ? parseInt(rawLimit, 10) || DEFAULT_LIMIT : DEFAULT_LIMIT));
  const skip = (page - 1) * limit;

  return { page, limit, skip, take: limit };
}

export function buildPaginationMeta(total: number, page: number, limit: number) {
  const totalPages = Math.ceil(total / limit);
  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}
