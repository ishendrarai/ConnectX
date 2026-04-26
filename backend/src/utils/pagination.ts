/**
 * src/utils/pagination.ts
 * Cursor-based pagination helpers (ObjectId cursor pattern).
 *
 * Query pattern: { _id: { $lt: cursor } } combined with .sort({ _id: -1 })
 * This is the ONLY pagination strategy used in ConnectX — no offset/skip.
 */

import { Types } from 'mongoose'

export interface CursorPageResult<T> {
  items: T[]
  nextCursor: string | null
  hasMore: boolean
}

/**
 * Given a raw array (fetched with limit + 1), determine whether there's
 * a next page and return the cursor for it.
 *
 * @param rows     Array fetched with `limit + 1` items
 * @param limit    Desired page size
 * @param idGetter Function to extract the string _id from each row
 */
export function buildCursorPage<T>(
  rows: T[],
  limit: number,
  idGetter: (row: T) => string
): CursorPageResult<T> {
  const hasMore = rows.length > limit
  if (hasMore) rows.pop()

  const nextCursor =
    hasMore && rows.length > 0 ? idGetter(rows[rows.length - 1]) : null

  return { items: rows, nextCursor, hasMore }
}

/**
 * Convert an optional cursor string to a MongoDB ObjectId filter.
 * Returns {} when no cursor is provided (first page).
 */
export function cursorFilter(
  cursor?: string
): Record<string, unknown> {
  if (!cursor) return {}
  return { _id: { $lt: new Types.ObjectId(cursor) } }
}

/**
 * Clamp a limit value between 1 and maxLimit (default 50).
 */
export function clampLimit(raw: number, maxLimit = 50): number {
  return Math.min(Math.max(1, raw), maxLimit)
}
