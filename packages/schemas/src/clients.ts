import { z } from 'zod'
import {
  amountRangeParams,
  csvOf,
  flagSchema,
  isoDateSchema,
  listParams,
  orderSchema,
} from './common'

export const clientInputSchema = z.object({
  name: z.string().trim().min(2, 'Enter the company name').max(80, 'Use up to 80 characters'),
  industry: z.string().min(1, 'Choose an industry'),
  country: z.string().min(1, 'Choose a country'),
  contactName: z
    .string()
    .trim()
    .min(1, 'Enter a contact person')
    .max(80, 'Use up to 80 characters'),
  contactEmail: z.email('Enter an email like name@company.com'),
})
export type ClientInput = z.infer<typeof clientInputSchema>

export const clientSchema = clientInputSchema.extend({
  id: z.string(),
  createdAt: isoDateSchema,
  activeCampaigns: z.number(),
  spend: z.number(),
  /** after refunds */
  revenue: z.number(),
  roi: z.number().nullable(),
})
export type Client = z.infer<typeof clientSchema>

export const clientSortSchema = z.enum([
  'name',
  'industry',
  'country',
  'contact',
  'active',
  'spend',
  'balance',
  'revenue',
  'roi',
])

export const clientQuerySchema = z.object({
  ...listParams,
  ...amountRangeParams,
  sort: clientSortSchema.default('spend'),
  order: orderSchema.default('desc'),
  industry: csvOf(z.string()).optional(),
  country: csvOf(z.string()).optional(),
  active: flagSchema.optional(),
})
export type ClientQuery = z.infer<typeof clientQuerySchema>

export const clientListSchema = z.object({
  items: z.array(clientSchema),
  total: z.number(),
  totals: z.object({ spend: z.number(), revenue: z.number() }),
})
export type ClientList = z.infer<typeof clientListSchema>

export const clientFacetsSchema = z.object({
  industries: z.array(z.string()),
  countries: z.array(z.string()),
})
export type ClientFacets = z.infer<typeof clientFacetsSchema>
