import { diffDays, periodSchema, timeseriesQuerySchema, type Period } from '@adledger/schemas'
import { Hono } from 'hono'
import { byChannel, summary, timeseries, topClients } from '../db/stats'
import type { AppEnv } from '../env'
import { query } from '../lib/validate'

/** Charts get a point for every day, so an endless period must not reach them. */
const MAX_DAYS = 3660

const isSane = ({ from, to }: Period) => from <= to && diffDays(from, to) < MAX_DAYS
const saneMessage = { path: ['to'], error: 'Choose an end date within 10 years after the start' }

const period = query(periodSchema.refine(isSane, saneMessage))
const campaignPeriod = query(timeseriesQuerySchema.refine(isSane, saneMessage))

export const stats = new Hono<AppEnv>()
  .get('/summary', period, async (c) => c.json(await summary(c.var.db, c.req.valid('query'))))
  .get('/timeseries', campaignPeriod, async (c) =>
    c.json(await timeseries(c.var.db, c.req.valid('query'))),
  )
  .get('/by-channel', period, async (c) => c.json(await byChannel(c.var.db, c.req.valid('query'))))
  .get('/top-clients', period, async (c) =>
    c.json(await topClients(c.var.db, c.req.valid('query'))),
  )
