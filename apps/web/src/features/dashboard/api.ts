import {
  channelStatsSchema,
  statsSummarySchema,
  timeseriesSchema,
  topClientsSchema,
  type Period,
  type TimeseriesQuery,
} from '@adledger/schemas'
import { keepPreviousData, useQuery } from '@tanstack/vue-query'
import { toValue, type MaybeRefOrGetter } from 'vue'
import type { z } from 'zod'
import { request } from '@/shared/lib/http'

function useStats<T, P extends Period>(
  schema: z.ZodType<T>,
  name: 'summary' | 'timeseries' | 'by-channel' | 'top-clients',
  params: MaybeRefOrGetter<P>,
) {
  return useQuery({
    queryKey: ['stats', name, params],
    queryFn: ({ signal }) =>
      request(schema, `/stats/${name}`, { query: { ...toValue(params) }, signal }),
    placeholderData: keepPreviousData,
  })
}

type PeriodSource = MaybeRefOrGetter<Period>

export const useSummary = (period: PeriodSource) => useStats(statsSummarySchema, 'summary', period)
export const useChannelStats = (period: PeriodSource) =>
  useStats(channelStatsSchema, 'by-channel', period)
export const useTopClients = (period: PeriodSource) =>
  useStats(topClientsSchema, 'top-clients', period)
export const useTimeseries = (query: MaybeRefOrGetter<TimeseriesQuery>) =>
  useStats(timeseriesSchema, 'timeseries', query)
