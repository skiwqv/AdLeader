import { describe, expect, it } from 'vitest'
import {
  addDays,
  campaignInputSchema,
  diffDays,
  eachDay,
  netRevenue,
  pace,
  parseQuery,
  roi,
  sumFlow,
  toCsv,
  toQuery,
  transactionQuerySchema,
} from '.'

describe('query params', () => {
  it('fills defaults for an empty URL', () => {
    expect(parseQuery(transactionQuerySchema, {})).toEqual({
      page: 1,
      pageSize: 50,
      sort: 'date',
      order: 'desc',
    })
  })

  it('survives a round trip through the URL', () => {
    const query = parseQuery(transactionQuerySchema, {
      channel: 'google,meta',
      min: '100.5',
      from: '2026-01-01',
      page: '3',
    })
    expect(query).toMatchObject({ channel: ['google', 'meta'], min: 100.5, page: 3 })
    expect(parseQuery(transactionQuerySchema, toQuery(query))).toEqual(query)
  })

  it('drops only the broken params of a hand-edited link', () => {
    const query = parseQuery(transactionQuerySchema, {
      page: '-4',
      pageSize: '9000',
      channel: 'google,fax',
      type: 'refund',
    })
    expect(query).toEqual({ page: 1, pageSize: 50, sort: 'date', order: 'desc', type: 'refund' })
  })

  it('omits empty values', () => {
    expect(toQuery({ a: '', b: [], c: undefined, d: false, e: true, f: 0 })).toEqual({
      e: '1',
      f: '0',
    })
  })
})

describe('money', () => {
  it('takes refunds out of revenue', () => {
    const flow = sumFlow([
      { type: 'spend', amount: 100 },
      { type: 'revenue', amount: 180 },
      { type: 'refund', amount: 30 },
    ])
    expect(netRevenue(flow)).toBe(150)
    expect(roi(flow.spend, netRevenue(flow))).toBe(0.5)
  })

  it('has no ROI without spend', () => {
    expect(roi(0, 500)).toBeNull()
  })
})

describe('dates', () => {
  it('crosses month, year and leap day boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29')
    expect(diffDays('2026-02-28', '2026-03-01')).toBe(1)
  })

  it('lists days inclusively', () => {
    expect(eachDay('2026-01-30', '2026-02-01')).toEqual(['2026-01-30', '2026-01-31', '2026-02-01'])
    expect(eachDay('2026-02-01', '2026-01-30')).toEqual([])
  })
})

describe('campaign', () => {
  const valid = {
    name: 'Winter sale',
    clientId: 'c1',
    channels: ['google'],
    budget: 5000,
    startDate: '2026-01-01',
    endDate: '2026-01-11',
    status: 'active',
  } as const

  it('accepts a valid campaign', () => {
    expect(campaignInputSchema.safeParse(valid).success).toBe(true)
  })

  it.each([
    ['name', { name: ' a ' }],
    ['clientId', { clientId: '' }],
    ['channels', { channels: [] }],
    ['budget', { budget: 0 }],
    ['budget', { budget: '' }],
    ['endDate', { endDate: '2026-01-01' }],
  ])('reports a broken %s', (field, patch) => {
    const result = campaignInputSchema.safeParse({ ...valid, ...patch })
    expect(result.error?.issues.map((issue) => issue.path[0])).toEqual([field])
  })

  it('compares spend with the calendar', () => {
    const at = (spent: number) =>
      pace({ ...valid, channels: ['google'], spent } as never, '2026-01-06')
    expect(at(2500)).toEqual({ spent: 0.5, time: 0.5, issue: null })
    expect(at(3000).issue).toBe('fast')
    expect(at(5001).issue).toBe('over')
  })
})

it('escapes quotes in CSV and disarms formulas, but leaves numbers alone', () => {
  expect(toCsv([['Say "hi"', -5, '=1+1']])).toBe('\uFEFF"Say ""hi""","-5","\'=1+1"')
})
