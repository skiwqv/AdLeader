import { createDb } from '@adledger/demo'
import {
  addDays,
  campaignQuerySchema,
  clientQuerySchema,
  parseQuery,
  today,
  transactionQuerySchema,
  transactionsToCsv,
} from '@adledger/schemas'
import { beforeAll, describe, expect, it } from 'vitest'
import { CAMPAIGNS, signIn } from './helpers'

/**
 * The same questions go to SQL and to the plain JavaScript version of the API.
 * Both were filled with the same data, so the answers must match to the cent.
 */
const NOW = today()
const reference = createDb(NOW, CAMPAIGNS)
let get: Awaited<ReturnType<typeof signIn>>['get']

beforeAll(async () => {
  ;({ get } = await signIn('viewer'))
})

/** JavaScript adds up floats, the database adds up cents. */
const rounded = (value: unknown): unknown =>
  JSON.parse(
    JSON.stringify(value, (_key, item: unknown) =>
      typeof item === 'number' ? Math.round(item * 1e4) / 1e4 : item,
    ),
  )
const params = (search: string) => Object.fromEntries(new URLSearchParams(search))

describe('transactions', () => {
  it.each([
    '',
    'page=3&pageSize=25',
    'page=9999',
    'type=refund&channel=google,meta',
    'clientId=c3,c5&min=50&max=200.5',
    'campaignId=k1&sort=amount&order=asc',
    `from=${addDays(NOW, -30)}&to=${addDays(NOW, -10)}`,
    'q=LUMEN',
    'q=click&sort=note&order=asc',
    'q=1000&sort=id',
    "q=100%25'--",
    'sort=client&order=asc&page=4',
    'sort=campaign',
    'sort=channel&page=2',
    'sort=type&order=asc&page=2',
    'type=nonsense&pageSize=7',
  ])('%s', async (search) => {
    const query = parseQuery(transactionQuerySchema, params(search))
    expect(rounded(await get(`/transactions?${search}`))).toEqual(
      rounded(reference.listTransactions(query)),
    )
  })

  it('exports the whole filter', async () => {
    const search = 'clientId=c3&sort=amount'
    const viewer = await signIn('viewer')
    const response = await viewer.send('GET', `/transactions/export?${search}`)
    const query = transactionQuerySchema.parse(params(search))
    expect(new TextDecoder('utf-8', { ignoreBOM: true }).decode(await response.arrayBuffer())).toBe(
      transactionsToCsv(reference.filterTransactions(query)),
    )
  })
})

it.each([
  '',
  'status=active&sort=budget&order=desc',
  'risk=1',
  'risk=1&status=active&sort=dates',
  'channel=tiktok,display&sort=channels',
  'sort=channels&order=desc',
  `from=${addDays(NOW, -40)}&to=${addDays(NOW, -20)}&sort=name`,
  'min=10000&max=20000&sort=client',
  'q=sale&clientId=c1,c2,c3,c4,c5,c6,c7,c8',
  'q=nothing-like-this',
])('campaigns: %s', async (search) => {
  const query = campaignQuerySchema.parse(params(search))
  expect(rounded(await get(`/campaigns?${search}`))).toEqual(
    rounded(reference.listCampaigns(query)),
  )
})

it.each([
  '',
  'pageSize=25&page=2',
  'min=5000.5&max=40000&sort=roi',
  'country=Poland,Germany&sort=balance&order=asc',
  'industry=Travel&active=1',
  'q=bank&sort=name',
  'sort=active',
  'sort=contact&order=asc',
])('clients: %s', async (search) => {
  const query = clientQuerySchema.parse(params(search))
  expect(rounded(await get(`/clients?${search}`))).toEqual(rounded(reference.listClients(query)))
})

it('single records and filter lists', async () => {
  expect(rounded(await get('/campaigns/k7'))).toEqual(rounded(reference.getCampaign('k7')))
  expect(rounded(await get('/clients/c7'))).toEqual(rounded(reference.getClient('c7')))
  expect(await get('/campaigns/options?clientId=c1,c2')).toEqual(
    reference.campaignOptions(['c1', 'c2']),
  )
  expect(await get('/clients/options')).toEqual(reference.clientOptions())
  expect(await get('/clients/facets')).toEqual(reference.clientFacets())
})

describe('stats', () => {
  it.each([7, 30, 90, 1000])('over %i days', async (days) => {
    const period = { from: addDays(NOW, 1 - days), to: NOW }
    const search = new URLSearchParams(period).toString()
    const answers = {
      summary: await get(`/stats/summary?${search}`),
      timeseries: await get(`/stats/timeseries?${search}`),
      ofCampaign: await get(`/stats/timeseries?${search}&campaignId=k2`),
      byChannel: await get(`/stats/by-channel?${search}`),
      topClients: await get(`/stats/top-clients?${search}`),
    }
    expect(rounded(answers)).toEqual(
      rounded({
        summary: reference.summary(period),
        timeseries: reference.timeseries(period),
        ofCampaign: reference.timeseries({ ...period, campaignId: 'k2' }),
        byChannel: reference.byChannel(period),
        topClients: reference.topClients(period),
      }),
    )
  })
})
