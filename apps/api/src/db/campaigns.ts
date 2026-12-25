import {
  campaignInputSchema,
  campaignSchema,
  campaignStatusSchema,
  FAST_MARGIN,
  today,
  type Campaign,
  type CampaignInput,
  type CampaignList,
  type CampaignPatch,
  type CampaignQuery,
  type Option,
} from '@adledger/schemas'
import { and, asc, count, desc, eq, gte, isNull, lte, ne, sql } from 'drizzle-orm'
import { invalid } from '../lib/errors'
import type { Database } from './client'
import { brokenConstraint } from './constraints'
import {
  asMoney,
  contains,
  direction,
  isOneOf,
  isWithin,
  pageOf,
  revenueSum,
  spendSum,
} from './expressions'
import { campaigns, clients, transactions } from './schema'

const isLive = isNull(campaigns.deletedAt)

/** Campaigns with their client, money and budget state, ready to be filtered like a table. */
function campaignView(db: Database, id?: string) {
  const flow = db
    .select({
      campaignId: transactions.campaignId,
      spend: spendSum.as('spend'),
      revenue: revenueSum.as('net_revenue'),
    })
    .from(transactions)
    .where(id === undefined ? undefined : eq(transactions.campaignId, id))
    .groupBy(transactions.campaignId)
    .as('flow')

  const { budget, startDate, endDate, status } = campaigns
  const spent = sql`coalesce(${flow.spend}, 0)`
  const daysTo = (day: unknown) => sql`(julianday(${day}) - julianday(${startDate}))`
  // the same rule as `pace` in the shared package
  const elapsed = sql`min(1, max(0, ${daysTo(today())} / ${daysTo(endDate)}))`
  const isAhead = sql`${status} = 'active' and ${spent} * 1.0 / ${budget} > ${elapsed} + ${FAST_MARGIN}`

  return db
    .select({
      id: campaigns.id,
      name: campaigns.name,
      clientId: campaigns.clientId,
      clientName: sql<string>`${clients.name}`.as('client_name'),
      channels: campaigns.channels,
      budget,
      startDate,
      endDate,
      status,
      spent: asMoney(sql`${flow.spend}`).as('spent'),
      revenue: asMoney(sql`${flow.revenue}`).as('revenue'),
      isAtRisk: sql<number>`(${spent} > ${budget} or (${isAhead}))`.as('is_at_risk'),
      position: sql<number>`${campaigns}.rowid`.as('position'),
    })
    .from(campaigns)
    .innerJoin(clients, eq(clients.id, campaigns.clientId))
    .leftJoin(flow, eq(flow.campaignId, campaigns.id))
    .where(and(isLive, id === undefined ? undefined : eq(campaigns.id, id)))
    .as('campaign')
}

export async function listCampaigns(db: Database, query: CampaignQuery): Promise<CampaignList> {
  const view = campaignView(db)

  const matches = and(
    isOneOf(view.clientId, query.clientId),
    query.channel &&
      sql`exists (select 1 from json_each(${view.channels}) where ${isOneOf(sql`value`, query.channel)})`,
    isWithin(view.budget, query.min, query.max),
    // campaigns that run at least one day inside the dates
    query.from ? gte(view.endDate, query.from) : undefined,
    query.to ? lte(view.startDate, query.to) : undefined,
    query.risk && sql`${view.isAtRisk}`,
    query.q ? contains(query.q, view.name, view.clientName) : undefined,
  )

  const sortColumns = {
    name: view.name,
    client: view.clientName,
    status: sql`instr(${campaignStatusSchema.options.join()}, ${view.status})`,
    channels: sql`rtrim(${view.channels}, ']')`,
    dates: view.startDate,
    budget: view.budget,
  } satisfies Record<CampaignQuery['sort'], unknown>

  const { limit, offset } = pageOf(query)
  const [rows, groups] = await db.batch([
    db
      .select()
      .from(view)
      .where(and(matches, query.status && eq(view.status, query.status)))
      .orderBy(direction(query.order)(sortColumns[query.sort]), desc(view.position))
      .limit(limit)
      .offset(offset),
    // one group per status answers both the tabs and the totals of the chosen tab
    db
      .select({
        status: view.status,
        total: count(),
        budget: asMoney(sql`sum(${view.budget})`),
        spent: asMoney(sql`sum(${view.spent})`),
        atRisk: sql<number>`sum(${view.isAtRisk})`,
      })
      .from(view)
      .where(matches)
      .groupBy(view.status),
  ])

  const chosen = groups.filter(({ status }) => !query.status || status === query.status)
  const sum = (key: 'total' | 'budget' | 'spent' | 'atRisk') =>
    chosen.reduce((total, group) => total + group[key], 0)
  const countOf = (status: Campaign['status']) =>
    groups.find((group) => group.status === status)?.total ?? 0

  return {
    items: rows.map((row) => campaignSchema.parse(row)),
    total: sum('total'),
    totals: { budget: sum('budget'), spent: sum('spent'), atRisk: sum('atRisk') },
    statusCounts: {
      active: countOf('active'),
      paused: countOf('paused'),
      draft: countOf('draft'),
      done: countOf('done'),
    },
  }
}

export async function getCampaign(db: Database, id: string): Promise<Campaign | null> {
  const [row] = await db.select().from(campaignView(db, id))
  return row ? campaignSchema.parse(row) : null
}

/** Runs a write and explains a client that does not exist as a form error. */
async function save(write: Promise<unknown>) {
  try {
    await write
  } catch (error) {
    if (brokenConstraint(error) === 'foreign key') throw invalid({ clientId: 'Choose a client' })
    throw error
  }
}

export async function createCampaign(db: Database, input: CampaignInput) {
  const id = crypto.randomUUID()
  await save(db.insert(campaigns).values({ ...input, id }))
  return getCampaign(db, id)
}

export async function updateCampaign(db: Database, id: string, patch: CampaignPatch) {
  const current = await getCampaign(db, id)
  if (!current) return null
  const input = campaignInputSchema.parse({ ...current, ...patch })
  await save(db.update(campaigns).set(input).where(eq(campaigns.id, id)))
  return getCampaign(db, id)
}

/** `false` when there is no such campaign. */
export async function deleteCampaign(db: Database, id: string): Promise<boolean> {
  const deleted = await db
    .update(campaigns)
    .set({ deletedAt: new Date().toISOString() })
    .where(and(eq(campaigns.id, id), isLive))
    .returning({ id: campaigns.id })
  return deleted.length > 0
}

/** Campaigns that can have transactions, for the filter list. */
export const campaignOptions = (db: Database, clientIds?: string[]): Promise<Option[]> =>
  db
    .select({ id: campaigns.id, name: campaigns.name, hint: clients.name })
    .from(campaigns)
    .innerJoin(clients, eq(clients.id, campaigns.clientId))
    .where(and(isLive, ne(campaigns.status, 'draft'), isOneOf(campaigns.clientId, clientIds)))
    .orderBy(asc(sql`${campaigns}.rowid`))
    .execute()
