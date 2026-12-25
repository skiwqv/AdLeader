import { transactionQuerySchema, transactionsToCsv } from '@adledger/schemas'
import { Hono } from 'hono'
import { allTransactions, listTransactions } from '../db/transactions'
import type { AppEnv } from '../env'
import { filters } from '../lib/validate'

export const transactions = new Hono<AppEnv>()
  .get('/', filters(transactionQuerySchema), async (c) =>
    c.json(await listTransactions(c.var.db, c.req.valid('query'))),
  )
  .get('/export', filters(transactionQuerySchema), async (c) => {
    const csv = transactionsToCsv(await allTransactions(c.var.db, c.req.valid('query')))
    return c.body(csv, 200, {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="transactions.csv"',
    })
  })
