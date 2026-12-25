import { parseQuery, toQuery } from '@adledger/schemas'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import type { z } from 'zod'

const VIEW_KEYS = new Set(['sort', 'order', 'page', 'pageSize'])

/**
 * Keeps list state (filters, sorting, page) in the URL, so a link opens exactly the same view.
 * Default values are left out of the address.
 */
export function useListQuery<TSchema extends z.ZodObject>(schema: TSchema) {
  type Query = z.infer<TSchema>
  const route = useRoute()
  const router = useRouter()
  const defaults = toQuery(schema.parse({}))

  const query = computed<Query>(() => parseQuery(schema, route.query))

  /** Any change of filters or sorting returns to the first page unless a page is given. */
  function patch(changes: Partial<Query>) {
    const next = toQuery({ ...query.value, page: undefined, ...changes })
    const changed = Object.entries(next).filter(([key, value]) => defaults[key] !== value)
    return router.replace({ query: Object.fromEntries(changed) })
  }

  // sorting and page size are a view, not a filter
  const filterKeys = Object.keys(schema.shape).filter((key) => !VIEW_KEYS.has(key))
  const hasFilters = computed(() =>
    filterKeys.some((key) => query.value[key as keyof Query] !== undefined),
  )
  const clearFilters = () =>
    patch(Object.fromEntries(filterKeys.map((key) => [key, undefined])) as Partial<Query>)

  return { query, patch, hasFilters, clearFilters }
}
