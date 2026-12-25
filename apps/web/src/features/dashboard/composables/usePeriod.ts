import { addDays, isoDateSchema, parseQuery, today, type Period } from '@adledger/schemas'
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { z } from 'zod'

export const PERIOD_PRESETS = [
  { id: '7', name: '7 days' },
  { id: '30', name: '30 days' },
  { id: '90', name: '90 days' },
] as const
export type PeriodPreset = (typeof PERIOD_PRESETS)[number]['id']
const DEFAULT_PRESET: PeriodPreset = '30'

const periodQuerySchema = z.object({
  period: z.enum(['7', '30', '90']).optional(),
  from: isoDateSchema.optional(),
  to: isoDateSchema.optional(),
})

/** `?from&to` wins over `?period`; anything unclear falls back to the last 30 days. */
export function resolvePeriod(
  raw: Record<string, unknown>,
  now: string,
): Period & { preset?: PeriodPreset } {
  const { period, from, to } = parseQuery(periodQuerySchema, raw)
  if (from && to && from <= to) return { from, to }
  const preset = period ?? DEFAULT_PRESET
  return { from: addDays(now, 1 - Number(preset)), to: now, preset }
}

export function usePeriod() {
  const route = useRoute()
  const router = useRouter()
  const resolved = computed(() => resolvePeriod(route.query, today()))
  const period = computed<Period>(() => ({ from: resolved.value.from, to: resolved.value.to }))

  // pushed, not replaced: Back returns to the previous period
  const preset = computed<PeriodPreset | undefined>({
    get: () => resolved.value.preset,
    set: (value) => void router.push({ query: value === DEFAULT_PRESET ? {} : { period: value } }),
  })
  const setPeriod = ({ from, to }: Period) => void router.push({ query: { from, to } })

  return { period, preset, setPeriod }
}
