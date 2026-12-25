import { Hono } from 'hono'
import { createDb } from './db/client'
import type { AppEnv } from './env'
import { handleError, notFound } from './lib/errors'
import { requireAdminToWrite, requireUser } from './lib/session'
import { auth } from './routes/auth'
import { campaigns } from './routes/campaigns'
import { clients } from './routes/clients'
import { stats } from './routes/stats'
import { transactions } from './routes/transactions'

export const app = new Hono<AppEnv>().basePath('/api')

app.onError(handleError)
app.notFound((c) => handleError(notFound('Page'), c))

app.use(async (c, next) => {
  c.set('db', createDb(c.env.DB))
  await next()
  c.header('Cache-Control', 'no-store')
})

app.route('/auth', auth)

// everything below needs a session
app.use(requireUser, requireAdminToWrite)
app.route('/transactions', transactions)
app.route('/campaigns', campaigns)
app.route('/clients', clients)
app.route('/stats', stats)
