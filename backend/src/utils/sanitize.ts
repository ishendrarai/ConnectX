/**
 * src/utils/sanitize.ts
 * Input sanitisation helpers.
 * Used as an extra layer beyond the express-mongo-sanitize + xss-clean middleware.
 */

/**
 * Strip basic XSS vectors from a raw string.
 * For full protection we rely on xss-clean middleware; this is defence-in-depth.
 */
export function stripXss(input: string): string {
  return input
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
}

/**
 * Remove MongoDB operator keys ($, .) from a plain object recursively.
 * Primarily guarded by express-mongo-sanitize — this is defence-in-depth.
 */
export function sanitizeMongoInput<T extends Record<string, unknown>>(
  obj: T
): Partial<T> {
  const clean: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(obj)) {
    if (key.startsWith('$') || key.includes('.')) continue
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      clean[key] = sanitizeMongoInput(value as Record<string, unknown>)
    } else {
      clean[key] = value
    }
  }
  return clean as Partial<T>
}
