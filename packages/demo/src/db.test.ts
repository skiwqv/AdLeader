import { campaignQuerySchema, clientQuerySchema, transactionQuerySchema } from '@adledger/schemas'
import { describe, expect, it } from 'vitest'
import { createDb } from './db'

const TODAY = '2026-12-25'

describe('mock API data', () => {
  it('has the volume the spec asks for and is the same on every load', () => {
    const query = transactionQuerySchema.parse({ pageSize: '25' })
    const list = createDb(TODAY).listTransactions(query)
    expect(list.total).toBeGreaterThan(20_000)
    expect(createDb(TODAY).listTransactions(query)).toEqual(list)
  })

  const db = createDb(TODAY, 60)

  it('pages without gaps or repeats', () => {
    const page = (n: number) =>
      db.listTransactions(transactionQuerySchema.parse({ page: n, pageSize: '100', sort: 'type' }))
    const pages = Math.ceil(page(1).total / 100)
    const ids = Array.from({ length: pages }, (_, i) => page(i + 1).items.map((t) => t.id)).flat()
    expect(new Set(ids).size).toBe(page(1).total)
  })

  it('counts totals over all pages of the filter', () => {
    const query = transactionQuerySchema.parse({ type: 'spend', channel: 'google', min: '50' })
    const rows = db.filterTransactions(query)
    const { total, totals } = db.listTransactions(query)
    expect(rows.every((t) => t.type === 'spend' && t.channel === 'google' && t.amount >= 50)).toBe(
      true,
    )
    expect(total).toBe(rows.length)
    expect(totals.spend).toBeCloseTo(rows.reduce((sum, t) => sum + t.amount, 0))
    expect(totals.revenue).toBe(0)
  })

  it('agrees between stats, clients and the ledger', () => {
    const everything = { from: '2020-01-01', to: TODAY }
    const { current } = db.summary(everything)
    const clients = db.listClients(clientQuerySchema.parse({}))
    const byDay = db.timeseries(everything)
    const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
    expect(clients.totals.spend).toBeCloseTo(current.spend)
    expect(clients.totals.revenue).toBeCloseTo(current.revenue)
    expect(sum(byDay.map((day) => day.revenue))).toBeCloseTo(current.revenue)
    expect(sum(db.byChannel(everything).map((c) => c.spend))).toBeCloseTo(current.spend)
  })

  it('keeps status counts independent of the status filter', () => {
    const all = db.listCampaigns(campaignQuerySchema.parse({}))
    const active = db.listCampaigns(campaignQuerySchema.parse({ status: 'active' }))
    expect(active.statusCounts).toEqual(all.statusCounts)
    expect(active.total).toBe(all.statusCounts.active)
  })
})
