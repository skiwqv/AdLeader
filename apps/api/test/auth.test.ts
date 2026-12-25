import { DEMO_ACCOUNTS } from '@adledger/schemas'
import { env } from 'cloudflare:workers'
import { sign } from 'hono/jwt'
import { describe, expect, it } from 'vitest'
import { call, signIn } from './helpers'

const login = (body: unknown) => call('/auth/login', { method: 'POST', body })

describe('session', () => {
  it('starts with an httpOnly cookie and ends on sign-out', async () => {
    const response = await login({ ...DEMO_ACCOUNTS.admin, email: 'ADMIN@adledger.demo' })
    expect(await response.json()).toEqual({
      id: 'admin',
      email: 'admin@adledger.demo',
      role: 'admin',
    })
    const cookie = response.headers.get('Set-Cookie') ?? ''
    expect(cookie).toMatch(/HttpOnly/)
    expect(cookie).toMatch(/SameSite=Lax/)
    expect((await call('/auth/me', { cookie })).status).toBe(200)

    const out = await call('/auth/logout', { method: 'POST', cookie })
    expect(out.status).toBe(204)
    expect(out.headers.get('Set-Cookie')).toMatch(/Max-Age=0/)
  })

  it('gives the same answer for a wrong password and an unknown email', async () => {
    const answers = await Promise.all([
      login({ ...DEMO_ACCOUNTS.admin, password: 'nope' }),
      login({ email: 'nobody@adledger.demo', password: 'nope' }),
    ])
    for (const answer of answers) {
      expect(answer.status).toBe(401)
      expect(await answer.json()).toEqual({
        error: { code: 'bad_credentials', message: 'Wrong email or password' },
      })
    }
  })

  it('explains a malformed request', async () => {
    const response = await login({ email: 'admin' })
    expect(response.status).toBe(422)
    expect(await response.json()).toMatchObject({
      error: { code: 'validation', details: { email: 'Enter an email like name@company.com' } },
    })
  })

  it.each([
    ['forged', 'another-secret', 3600],
    ['expired', env.JWT_SECRET, -1],
  ])('rejects a %s token', async (_name, secret, lifetime) => {
    const exp = Math.floor(Date.now() / 1000) + lifetime
    const user = { id: 'admin', email: 'admin@adledger.demo', role: 'admin', exp }
    const cookie = `adledger_session=${await sign(user, secret, 'HS256')}`
    expect((await call('/auth/me', { cookie })).status).toBe(401)
  })
})

describe('access', () => {
  it.each([
    '/transactions',
    '/transactions/export',
    '/campaigns',
    '/clients/c1',
    '/stats/summary?from=2026-01-01&to=2026-01-31',
  ])('needs a session for %s', async (path) => {
    expect((await call(path)).status).toBe(401)
  })

  it.each([
    ['POST', '/campaigns'],
    ['PATCH', '/campaigns/k1'],
    ['DELETE', '/campaigns/k1'],
    ['POST', '/clients'],
    ['PATCH', '/clients/c1'],
  ])('does not let a viewer %s %s', async (method, path) => {
    const viewer = await signIn('viewer')
    const response = await viewer.send(method, path, method === 'DELETE' ? undefined : {})
    expect(response.status).toBe(403)
    expect(await response.json()).toMatchObject({ error: { code: 'forbidden' } })
  })
})
