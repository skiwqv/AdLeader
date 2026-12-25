import { z } from 'zod'

export const isoDateSchema = z.iso.date()

/** `?channel=google,meta` ⇄ `['google', 'meta']` */
export const csvOf = <T extends z.ZodType<unknown, string>>(item: T) =>
  z
    .string()
    .min(1)
    .transform((value) => value.split(','))
    .pipe(z.array(item))

/** `?risk=1` ⇄ `true` */
export const flagSchema = z.literal('1').transform(() => true as const)

const amountParam = z
  .string()
  .regex(/^\d+(\.\d+)?$/)
  .transform(Number)

export const PAGE_SIZES = [25, 50, 100] as const
export const orderSchema = z.enum(['asc', 'desc'])
export type Order = z.infer<typeof orderSchema>

export const listParams = {
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().pipe(z.literal(PAGE_SIZES)).default(50),
  q: z.string().trim().min(1).max(100).optional(),
}

export const amountRangeParams = { min: amountParam.optional(), max: amountParam.optional() }
export const dateRangeParams = { from: isoDateSchema.optional(), to: isoDateSchema.optional() }

export const periodSchema = z.object({ from: isoDateSchema, to: isoDateSchema })
export type Period = z.infer<typeof periodSchema>

export const optionSchema = z.object({
  id: z.string(),
  name: z.string(),
  hint: z.string().optional(),
})
export type Option = z.infer<typeof optionSchema>

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string(),
    message: z.string(),
    /** field name → message, for validation errors */
    details: z.record(z.string(), z.string()).optional(),
  }),
})
export type ApiErrorBody = z.infer<typeof apiErrorSchema>['error']
