import {
  addDays,
  campaignInputSchema,
  campaignStatusSchema,
  channelSchema,
  diffDays,
  eachDay,
  netRevenue,
  pace,
  roi,
  sumFlow,
  type Campaign,
  type CampaignInput,
  type CampaignList,
  type CampaignPatch,
  type CampaignQuery,
  type CampaignStatus,
  type ChannelStats,
  type Client,
  type ClientFacets,
  type ClientInput,
  type ClientList,
  type ClientQuery,
  type Flow,
  type Option,
  type Order,
  type Period,
  type PeriodStats,
  type StatsSummary,
  type Timeseries,
  type TimeseriesQuery,
  type TopClients,
  type Transaction,
  type TransactionList,
  type TransactionQuery,
} from '@adledger/schemas'
import { createSeed, type CampaignRow, type TransactionRow } from './seed'

/**
 * The API's behaviour in plain JavaScript over arrays. The web app runs on it when there is no
 * server, and the API tests compare every SQL query with it. Changes live as long as the object.
 */

type SortKey = string | number

// one collator for all rows: creating it per comparison is what makes such sorts slow
const byId = new Intl.Collator('en', { numeric: true })

const EMPTY: Flow = { spend: 0, revenue: 0, refund: 0 }

const includes = <T>(list: readonly T[] | undefined, value: T) => !list || list.includes(value)
const within = (value: number, min = -Infinity, max = Infinity) => value >= min && value <= max
const matches = (q: string | undefined, ...fields: (string | number)[]) =>
  !q || fields.some((field) => String(field).toLowerCase().includes(q.toLowerCase()))

function sortBy<T extends { id: string | number }>(
  rows: T[],
  key: (row: T) => SortKey,
  order: Order,
) {
  const sign = order === 'asc' ? 1 : -1
  return rows
    .map((row) => ({ row, key: key(row) }))
    .sort((a, b) => {
      if (a.key !== b.key) return a.key < b.key ? -sign : sign
      return byId.compare(String(b.row.id), String(a.row.id))
    })
    .map(({ row }) => row)
}

const paginate = <T>(rows: T[], { page, pageSize }: { page: number; pageSize: number }) =>
  rows.slice((page - 1) * pageSize, page * pageSize)

function groupFlow(rows: TransactionRow[], key: (row: TransactionRow) => string) {
  const groups = new Map<string, Flow>()
  for (const row of rows) {
    const flow = groups.get(key(row)) ?? { ...EMPTY }
    flow[row.type] += row.amount
    groups.set(key(row), flow)
  }
  return groups
}

export class ConflictError extends Error {
  constructor(
    message: string,
    readonly details: Record<string, string>,
  ) {
    super(message)
  }
}

export function createDb(today: string, campaignCount?: number) {
  const { clients, campaigns, transactions } = createSeed(today, campaignCount)
  const byCampaign = groupFlow(transactions, (t) => t.campaignId)
  const byClient = groupFlow(transactions, (t) => t.clientId)

  const clientName = (id: string) => clients.find((c) => c.id === id)?.name ?? 'Unknown'
  const inPeriod = ({ from, to }: Period) =>
    transactions.filter((t) => t.date >= from && t.date <= to)

  /* ---------- transactions ---------- */

  function filterTransactions(query: TransactionQuery): Transaction[] {
    const names = new Map(clients.map((c) => [c.id, c.name]))
    const campaignNames = new Map(campaigns.map((c) => [c.id, c.name]))
    const rows: Transaction[] = []
    for (const t of transactions) {
      if (query.type && t.type !== query.type) continue
      if (query.from && t.date < query.from) continue
      if (query.to && t.date > query.to) continue
      if (!includes(query.clientId, t.clientId) || !includes(query.campaignId, t.campaignId))
        continue
      if (!includes(query.channel, t.channel) || !within(t.amount, query.min, query.max)) continue
      const row: Transaction = {
        ...t,
        campaignName: campaignNames.get(t.campaignId) ?? 'Deleted campaign',
        clientName: names.get(t.clientId) ?? 'Unknown',
      }
      if (matches(query.q, row.id, row.campaignName, row.clientName, row.note)) rows.push(row)
    }
    const keys: Record<TransactionQuery['sort'], (t: Transaction) => SortKey> = {
      date: (t) => t.date,
      id: (t) => t.id,
      client: (t) => t.clientName,
      campaign: (t) => t.campaignName,
      channel: (t) => t.channel,
      type: (t) => t.type,
      amount: (t) => t.amount,
      note: (t) => t.note,
    }
    return sortBy(rows, keys[query.sort], query.order)
  }

  function listTransactions(query: TransactionQuery): TransactionList {
    const rows = filterTransactions(query)
    return { items: paginate(rows, query), total: rows.length, totals: sumFlow(rows) }
  }

  /* ---------- campaigns ---------- */

  const toCampaign = (row: CampaignRow): Campaign => {
    const flow = byCampaign.get(row.id) ?? EMPTY
    return {
      ...row,
      clientName: clientName(row.clientId),
      spent: flow.spend,
      revenue: netRevenue(flow),
    }
  }

  function listCampaigns(query: CampaignQuery): CampaignList {
    const base = campaigns
      .map(toCampaign)
      .filter(
        (c) =>
          includes(query.clientId, c.clientId) &&
          (!query.channel || c.channels.some((channel) => query.channel?.includes(channel))) &&
          within(c.budget, query.min, query.max) &&
          (!query.from || c.endDate >= query.from) &&
          (!query.to || c.startDate <= query.to) &&
          (!query.risk || pace(c, today).issue !== null) &&
          matches(query.q, c.name, c.clientName),
      )
    const rows = base.filter((c) => !query.status || c.status === query.status)
    const keys: Record<CampaignQuery['sort'], (c: Campaign) => SortKey> = {
      name: (c) => c.name,
      client: (c) => c.clientName,
      status: (c) => campaignStatusSchema.options.indexOf(c.status),
      channels: (c) => c.channels.join(),
      dates: (c) => c.startDate,
      budget: (c) => c.budget,
    }
    const countOf = (status: CampaignStatus) => base.filter((c) => c.status === status).length
    return {
      items: paginate(sortBy(rows, keys[query.sort], query.order), query),
      total: rows.length,
      totals: {
        budget: rows.reduce((sum, c) => sum + c.budget, 0),
        spent: rows.reduce((sum, c) => sum + c.spent, 0),
        atRisk: rows.filter((c) => pace(c, today).issue !== null).length,
      },
      statusCounts: {
        active: countOf('active'),
        paused: countOf('paused'),
        draft: countOf('draft'),
        done: countOf('done'),
      },
    }
  }

  const findCampaign = (id: string) => campaigns.find((c) => c.id === id)

  function getCampaign(id: string): Campaign | null {
    const row = findCampaign(id)
    return row ? toCampaign(row) : null
  }

  function createCampaign(input: CampaignInput): Campaign {
    const row = { ...input, id: `k${Date.now()}` }
    campaigns.push(row)
    return toCampaign(row)
  }

  function updateCampaign(id: string, patch: CampaignPatch): Campaign | null {
    const row = findCampaign(id)
    if (!row) return null
    Object.assign(row, campaignInputSchema.parse({ ...row, ...patch }))
    return toCampaign(row)
  }

  function deleteCampaign(id: string): boolean {
    const index = campaigns.findIndex((c) => c.id === id)
    if (index < 0) return false
    campaigns.splice(index, 1)
    return true
  }

  const campaignOptions = (clientIds?: string[]): Option[] =>
    campaigns
      .filter((c) => c.status !== 'draft' && includes(clientIds, c.clientId))
      .map((c) => ({ id: c.id, name: c.name, hint: clientName(c.clientId) }))

  /* ---------- clients ---------- */

  const toClient = (row: (typeof clients)[number]): Client => {
    const flow = byClient.get(row.id) ?? EMPTY
    const revenue = netRevenue(flow)
    return {
      ...row,
      activeCampaigns: campaigns.filter((c) => c.clientId === row.id && c.status === 'active')
        .length,
      spend: flow.spend,
      revenue,
      roi: roi(flow.spend, revenue),
    }
  }

  function listClients(query: ClientQuery): ClientList {
    const rows = clients
      .map(toClient)
      .filter(
        (c) =>
          includes(query.industry, c.industry) &&
          includes(query.country, c.country) &&
          within(c.spend, query.min, query.max) &&
          (!query.active || c.activeCampaigns > 0) &&
          matches(query.q, c.name, c.industry, c.country, c.contactName, c.contactEmail),
      )
    const keys: Record<ClientQuery['sort'], (c: Client) => SortKey> = {
      name: (c) => c.name,
      industry: (c) => c.industry,
      country: (c) => c.country,
      contact: (c) => c.contactName,
      active: (c) => c.activeCampaigns,
      spend: (c) => c.spend,
      balance: (c) => c.revenue - c.spend,
      revenue: (c) => c.revenue,
      roi: (c) => c.roi ?? -Infinity,
    }
    return {
      items: paginate(sortBy(rows, keys[query.sort], query.order), query),
      total: rows.length,
      totals: {
        spend: rows.reduce((sum, c) => sum + c.spend, 0),
        revenue: rows.reduce((sum, c) => sum + c.revenue, 0),
      },
    }
  }

  const findClient = (id: string) => clients.find((c) => c.id === id)

  function getClient(id: string): Client | null {
    const row = findClient(id)
    return row ? toClient(row) : null
  }

  function assertNameIsFree(name: string, exceptId?: string) {
    const isTaken = clients.some(
      (c) => c.id !== exceptId && c.name.toLowerCase() === name.toLowerCase(),
    )
    if (isTaken) {
      const message = 'A client with this name already exists'
      throw new ConflictError(message, { name: message })
    }
  }

  function createClient(input: ClientInput): Client {
    assertNameIsFree(input.name)
    const row = { ...input, id: `c${Date.now()}`, createdAt: today }
    clients.push(row)
    return toClient(row)
  }

  function updateClient(id: string, input: ClientInput): Client | null {
    const row = findClient(id)
    if (!row) return null
    assertNameIsFree(input.name, id)
    Object.assign(row, input)
    return toClient(row)
  }

  const clientOptions = (): Option[] =>
    clients
      .map((c) => ({ id: c.id, name: c.name, hint: c.industry }))
      .sort((a, b) => a.name.localeCompare(b.name))

  const clientFacets = (): ClientFacets => ({
    industries: [...new Set(clients.map((c) => c.industry))].sort(),
    countries: [...new Set(clients.map((c) => c.country))].sort(),
  })

  /* ---------- stats ---------- */

  function periodStats(period: Period): PeriodStats {
    const rows = inPeriod(period)
    const flow = sumFlow(rows)
    const revenue = netRevenue(flow)
    return {
      spend: flow.spend,
      revenue,
      roi: roi(flow.spend, revenue),
      activeCampaigns: campaigns.filter(
        (c) =>
          (c.status === 'active' || c.status === 'done') &&
          c.startDate <= period.to &&
          c.endDate >= period.to,
      ).length,
      transactions: rows.length,
    }
  }

  function summary({ from, to }: Period): StatsSummary {
    const length = diffDays(from, to) + 1
    return {
      current: periodStats({ from, to }),
      previous: periodStats({ from: addDays(from, -length), to: addDays(from, -1) }),
    }
  }

  function timeseries({ from, to, campaignId }: TimeseriesQuery): Timeseries {
    const rows = inPeriod({ from, to }).filter((t) => !campaignId || t.campaignId === campaignId)
    const byDay = groupFlow(rows, (t) => t.date)
    return eachDay(from, to).map((date) => {
      const flow = byDay.get(date) ?? EMPTY
      return { date, spend: flow.spend, revenue: netRevenue(flow) }
    })
  }

  function byChannel(period: Period): ChannelStats {
    const groups = groupFlow(inPeriod(period), (t) => t.channel)
    return channelSchema.options.map((channel) => {
      const flow = groups.get(channel) ?? EMPTY
      return { channel, spend: flow.spend, revenue: netRevenue(flow) }
    })
  }

  function topClients(period: Period, limit = 5): TopClients {
    return [...groupFlow(inPeriod(period), (t) => t.clientId)]
      .map(([id, flow]) => ({
        id,
        name: clientName(id),
        spend: flow.spend,
        revenue: netRevenue(flow),
      }))
      .sort((a, b) => b.spend - a.spend)
      .slice(0, limit)
  }

  return {
    filterTransactions,
    listTransactions,
    listCampaigns,
    getCampaign,
    createCampaign,
    updateCampaign,
    deleteCampaign,
    campaignOptions,
    listClients,
    getClient,
    createClient,
    updateClient,
    clientOptions,
    clientFacets,
    summary,
    timeseries,
    byChannel,
    topClients,
  }
}

export type Db = ReturnType<typeof createDb>
