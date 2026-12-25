import { loginInputSchema } from '@adledger/schemas'
import { Hono } from 'hono'
import { findByCredentials } from '../db/users'
import type { AppEnv } from '../env'
import { ApiError } from '../lib/errors'
import { endSession, requireUser, startSession } from '../lib/session'
import { body } from '../lib/validate'

export const auth = new Hono<AppEnv>()
  .post('/login', body(loginInputSchema), async (c) => {
    const { email, password } = c.req.valid('json')
    const user = await findByCredentials(c.var.db, email, password)
    if (!user) throw new ApiError(401, 'bad_credentials', 'Wrong email or password')
    await startSession(c, user)
    return c.json(user)
  })
  .post('/logout', (c) => {
    endSession(c)
    return c.body(null, 204)
  })
  .get('/me', requireUser, (c) => c.json(c.var.user))
