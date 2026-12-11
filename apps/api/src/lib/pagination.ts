import type { Request } from "express";

export interface Pagination {
  page: number;
  limit: number;
  skip: number;
}

export interface PaginatedResult<T> {
  data: T[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

const MAX_LIMIT = 50;
const DEFAULT_LIMIT = 20;

/**
 * Parse `?page=1&limit=20` from req.query with safe defaults and caps.
 */
export function getPagination(req: Request): Pagination {
  const pageRaw = req.query.page ? Number(req.query.page) : 1;
  const limitRaw = req.query.limit ? Number(req.query.limit) : DEFAULT_LIMIT;

  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? Math.floor(pageRaw) : 1;
  const limit = Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(Math.floor(limitRaw), MAX_LIMIT) : DEFAULT_LIMIT;

  return { page, limit, skip: (page - 1) * limit };
}

/**
 * Wrap a paginated response into the contract §5.4 shape: { data, meta }.
 */
export function paginated<T>(data: T[], total: number, p: Pagination): PaginatedResult<T> {
  return {
    data,
    meta: {
      page: p.page,
      limit: p.limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / p.limit)),
    },
  };
}