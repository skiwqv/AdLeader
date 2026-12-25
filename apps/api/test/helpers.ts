import { DEMO_ACCOUNTS, type Role } from '@adledger/schemas'
import { env } from 'cloudflare:workers'
import { app } from '../src/app'

/** Fewer than in the real demo: enough for every filter, and the tests stay fast. */
export const CAMPAIGNS = 80

interface Call {
  method?: string
  body?: unknown
  cookie?: string
}

export function call(path: string, { method = 'GET', body, cookie }: Call = {}) {
  const headers = new Headers()
  if (cookie) headers.set('Cookie', cookie)
  if (body !== undefined) headers.set('Content-Type', 'application/json')
  const init = { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }
  return app.request(`/api${path}`, init, env)
}

/** Signs in and returns a client that sends the session with every call. */
export async function signIn(role: Role) {
  const response = await call('/auth/login', { method: 'POST', body: DEMO_ACCOUNTS[role] })
  const cookie = response.headers.get('Set-Cookie')?.split(';')[0]
  return {
    send: (method: string, path: string, body?: unknown) => call(path, { method, body, cookie }),
    get: async <T = unknown>(path: string): Promise<T> => (await call(path, { cookie })).json(),
  }
}
