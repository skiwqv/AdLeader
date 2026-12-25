import { z } from 'zod'
import { channelSchema } from './campaigns'
import { isoDateSchema } from './common'

const periodStatsSchema = z.object({
  spend: z.number(),
  /** after refunds */
  revenue: z.number(),
  roi: z.number().nullable(),
  activeCampaigns: z.number(),
  transactions: z.number(),
})
export type PeriodStats = z.infer<typeof periodStatsSchema>

export const statsSummarySchema = z.object({
  current: periodStatsSchema,
  /** the same number of days right before the period */
  previous: periodStatsSchema,
})
export type StatsSummary = z.infer<typeof statsSummarySchema>

export const timeseriesQuerySchema = z.object({
  from: isoDateSchema,
  to: isoDateSchema,
  campaignId: z.string().optional(),
})
export type TimeseriesQuery = z.infer<typeof timeseriesQuerySchema>

export const timeseriesSchema = z.array(
  z.object({ date: isoDateSchema, spend: z.number(), revenue: z.number() }),
)
export type Timeseries = z.infer<typeof timeseriesSchema>

export const channelStatsSchema = z.array(
  z.object({ channel: channelSchema, spend: z.number(), revenue: z.number() }),
)
export type ChannelStats = z.infer<typeof channelStatsSchema>

export const topClientsSchema = z.array(
  z.object({ id: z.string(), name: z.string(), spend: z.number(), revenue: z.number() }),
)
export type TopClients = z.infer<typeof topClientsSchema>
