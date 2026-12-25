import { parseQuery } from '@adledger/schemas'
import { validator } from 'hono/validator'
import type { z } from 'zod'

/** The request body. Anything wrong is answered with field errors. */
export const body = <T>(schema: z.ZodType<T>) =>
  validator('json', (value: unknown) => schema.parse(value))

/** Required query parameters. */
export const query = <T>(schema: z.ZodType<T>) =>
  validator('query', (value: unknown) => schema.parse(value))

/** List filters. A broken one is ignored, as in the web app: an old link should still open. */
export const filters = <T extends z.ZodObject>(schema: T) =>
  validator('query', (value: Record<string, unknown>) => parseQuery(schema, value))
