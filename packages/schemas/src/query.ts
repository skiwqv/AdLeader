import type { z } from 'zod'

type QueryValue = string | number | boolean | readonly string[] | null | undefined

/** Serialises typed params to the form the query schemas parse. Empty values are dropped. */
export function toQuery(params: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, raw] of Object.entries(params)) {
    const value = raw as QueryValue
    if (value === undefined || value === null || value === '' || value === false) continue
    const text = Array.isArray(value) ? value.join(',') : value === true ? '1' : String(value)
    if (text) out[key] = text
  }
  return out
}

/**
 * Parses untrusted URL params. Anything invalid is ignored rather than breaking the page:
 * a hand-edited link should still open.
 */
export function parseQuery<T extends z.ZodObject>(
  schema: T,
  raw: Record<string, unknown>,
): z.infer<T> {
  const first = schema.safeParse(raw)
  if (first.success) return first.data
  const broken = new Set(first.error.issues.map((issue) => String(issue.path[0])))
  return schema.parse(Object.fromEntries(Object.entries(raw).filter(([key]) => !broken.has(key))))
}
