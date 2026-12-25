import type { ApiErrorBody } from '@adledger/schemas'
import type { Context } from 'hono'
import { HTTPException } from 'hono/http-exception'
import type { ContentfulStatusCode } from 'hono/utils/http-status'
import { ZodError } from 'zod'

type Details = Record<string, string>

export class ApiError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    message: string,
    readonly details?: Details,
  ) {
    super(message)
  }
}

export const unauthorized = () => new ApiError(401, 'unauthorized', 'Sign in first')
export const forbidden = () => new ApiError(403, 'forbidden', 'Only admins can change data')
export const notFound = (what: string) => new ApiError(404, 'not_found', `${what} not found`)
export const conflict = (message: string, details: Details) =>
  new ApiError(409, 'conflict', message, details)
export const invalid = (details: Details) =>
  new ApiError(422, 'validation', 'Check the highlighted fields', details)

/** For lookups that answer `null` when there is nothing. */
export function orNotFound<T>(value: T | null, what: string): T {
  if (value === null) throw notFound(what)
  return value
}

function toApiError(error: Error): ApiError {
  if (error instanceof ApiError) return error
  if (error instanceof ZodError)
    return invalid(Object.fromEntries(error.issues.map((i) => [i.path.join('.'), i.message])))
  if (error instanceof HTTPException)
    return new ApiError(error.status, 'bad_request', error.message)
  console.error(error)
  return new ApiError(500, 'internal', 'Something went wrong on the server')
}

/** Every failure leaves the API as `{ error: { code, message, details } }`. */
export function handleError(error: Error, c: Context) {
  const { status, code, message, details } = toApiError(error)
  const body: ApiErrorBody = { code, message, details }
  return c.json({ error: body }, status)
}
