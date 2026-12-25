import { z } from 'zod'
import {
  amountRangeParams,
  csvOf,
  dateRangeParams,
  flagSchema,
  isoDateSchema,
  listParams,
  orderSchema,
} from './common'

export const channelSchema = z.enum(['google', 'meta', 'tiktok', 'display'])
export type Channel = z.infer<typeof channelSchema>

export const campaignStatusSchema = z.enum(['active', 'paused', 'draft', 'done'])
export type CampaignStatus = z.infer<typeof campaignStatusSchema>

const campaignFields = z.object({
  name: z.string().trim().min(3, 'Use at least 3 characters').max(80, 'Use up to 80 characters'),
  clientId: z.string().min(1, 'Choose a client'),
  channels: z.array(channelSchema).min(1, 'Pick at least one channel'),
  budget: z.number('Enter a budget').positive('Budget must be above zero'),
  startDate: isoDateSchema,
  endDate: isoDateSchema,
  status: campaignStatusSchema,
})

export const campaignInputSchema = campaignFields.refine((c) => c.endDate > c.startDate, {
  path: ['endDate'],
  error: 'The campaign must run for at least 2 days',
})
export type CampaignInput = z.infer<typeof campaignInputSchema>

/** The server merges a patch into the stored campaign and checks the result with the full schema. */
export const campaignPatchSchema = campaignFields.partial()
export type CampaignPatch = z.infer<typeof campaignPatchSchema>

export const campaignSchema = campaignFields.extend({
  id: z.string(),
  clientName: z.string(),
  spent: z.number(),
  revenue: z.number(),
})
export type Campaign = z.infer<typeof campaignSchema>

export const campaignSortSchema = z.enum([
  'name',
  'client',
  'status',
  'channels',
  'dates',
  'budget',
])

export const campaignQuerySchema = z.object({
  ...listParams,
  ...amountRangeParams,
  ...dateRangeParams,
  sort: campaignSortSchema.default('status'),
  order: orderSchema.default('asc'),
  status: campaignStatusSchema.optional(),
  clientId: csvOf(z.string()).optional(),
  channel: csvOf(channelSchema).optional(),
  risk: flagSchema.optional(),
})
export type CampaignQuery = z.infer<typeof campaignQuerySchema>

export const campaignListSchema = z.object({
  items: z.array(campaignSchema),
  total: z.number(),
  totals: z.object({ budget: z.number(), spent: z.number(), atRisk: z.number() }),
  /** counts per status for the same filters, ignoring the status filter itself */
  statusCounts: z.record(campaignStatusSchema, z.number()),
})
export type CampaignList = z.infer<typeof campaignListSchema>
