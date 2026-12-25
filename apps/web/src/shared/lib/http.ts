import { apiErrorSchema, toQuery } from '@adledger/schemas'
import type { z } from 'zod'

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details: Record<string, string> = {},
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  query?: Record<string, unknown>
  body?: unknown
  signal?: AbortSignal
}

const BASE_URL = '/api'
let onUnauthorized: () => void = () => undefined

/** Called when the session is gone, so the app can send the person to sign in. */
export function setUnauthorizedHandler(handler: () => void) {
  onUnauthorized = handler
}

export function apiUrl(path: string, query: Record<string, unknown> = {}) {
  const search = new URLSearchParams(toQuery(query)).toString()
  return `${BASE_URL}${path}${search ? `?${search}` : ''}`
}

async function toApiError(response: Response) {
  const body = apiErrorSchema.safeParse(await response.json().catch(() => null))
  if (!body.success)
    return new ApiError(response.status, 'unknown', 'The server did not respond as expected')
  const { code, message, details } = body.data.error
  return new ApiError(response.status, code, message, details)
}

export async function send(path: string, options: RequestOptions = {}): Promise<Response> {
  const { method = 'GET', query, body, signal } = options
  const response = await fetch(new URL(apiUrl(path, query), location.origin), {
    method,
    signal,
    credentials: 'same-origin',
    ...(body !== undefined && {
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }),
  })
  if (response.ok) return response
  const error = await toApiError(response)
  if (error.code === 'unauthorized') onUnauthorized()
  throw error
}

/** Sends a request and checks the answer against the shared contract. */
export async function request<T>(
  schema: z.ZodType<T>,
  path: string,
  options?: RequestOptions,
): Promise<T> {
  const response = await send(path, options)
  return schema.parse(await response.json())
}
