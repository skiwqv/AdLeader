import { z } from 'zod'
import { channelSchema } from './campaigns'
import {
  amountRangeParams,
  csvOf,
  dateRangeParams,
  isoDateSchema,
  listParams,
  orderSchema,
} from './common'

export const transactionTypeSchema = z.enum(['spend', 'revenue', 'refund'])
export type TransactionType = z.infer<typeof transactionTypeSchema>

export const transactionSchema = z.object({
  id: z.number().int(),
  campaignId: z.string(),
  campaignName: z.string(),
  clientId: z.string(),
  clientName: z.string(),
  channel: channelSchema,
  type: transactionTypeSchema,
  amount: z.number().positive(),
  date: isoDateSchema,
  note: z.string(),
})
export type Transaction = z.infer<typeof transactionSchema>

export const transactionSortSchema = z.enum([
  'date',
  'id',
  'client',
  'campaign',
  'channel',
  'type',
  'amount',
  'note',
])

export const transactionQuerySchema = z.object({
  ...listParams,
  ...amountRangeParams,
  ...dateRangeParams,
  sort: transactionSortSchema.default('date'),
  order: orderSchema.default('desc'),
  type: transactionTypeSchema.optional(),
  clientId: csvOf(z.string()).optional(),
  campaignId: csvOf(z.string()).optional(),
  channel: csvOf(channelSchema).optional(),
})
export type TransactionQuery = z.infer<typeof transactionQuerySchema>

export const transactionListSchema = z.object({
  items: z.array(transactionSchema),
  total: z.number(),
  totals: z.object({ spend: z.number(), revenue: z.number(), refund: z.number() }),
})
export type TransactionList = z.infer<typeof transactionListSchema>
