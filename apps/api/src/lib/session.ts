import { userSchema, type User } from '@adledger/schemas'
import type { Context } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { defineMiddleware } from 'hono/handler'
import { sign, verify } from 'hono/jwt'
import type { AppEnv } from '../env'
import { forbidden, unauthorized } from './errors'

const COOKIE = 'adledger_session'
const LIFETIME_S = 7 * 24 * 60 * 60
const ALGORITHM = 'HS256'

export async function startSession(c: Context<AppEnv>, user: User) {
  const expiresAt = Math.floor(Date.now() / 1000) + LIFETIME_S
  const token = await sign({ ...user, exp: expiresAt }, c.env.JWT_SECRET, ALGORITHM)
  setCookie(c, COOKIE, token, {
    httpOnly: true,
    // plain http is only used on localhost
    secure: new URL(c.req.url).protocol === 'https:',
    // other sites can't send requests on the user's behalf
    sameSite: 'Lax',
    path: '/',
    maxAge: LIFETIME_S,
  })
}

export const endSession = (c: Context<AppEnv>) => deleteCookie(c, COOKIE, { path: '/' })

async function readSession(c: Context<AppEnv>): Promise<User | null> {
  const token = getCookie(c, COOKIE)
  if (!token) return null
  try {
    return userSchema.parse(await verify(token, c.env.JWT_SECRET, ALGORITHM))
  } catch {
    return null // forged, expired or from an older version
  }
}

export const requireUser = defineMiddleware<AppEnv>(async (c, next) => {
  const user = await readSession(c)
  if (!user) throw unauthorized()
  c.set('user', user)
  await next()
})

/** Everyone signed in may read, only admins may write. New routes get this without asking. */
export const requireAdminToWrite = defineMiddleware<AppEnv>(async (c, next) => {
  const isReading = c.req.method === 'GET' || c.req.method === 'HEAD'
  if (!isReading && c.var.user.role !== 'admin') throw forbidden()
  await next()
})
