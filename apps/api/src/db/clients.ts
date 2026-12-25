import {
  clientSchema,
  today,
  type Client,
  type ClientFacets,
  type ClientInput,
  type ClientList,
  type ClientQuery,
  type Option,
} from '@adledger/schemas'
import { and, asc, count, desc, eq, isNull, sql } from 'drizzle-orm'
import { conflict } from '../lib/errors'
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
import { campaigns, clients, toCents, transactions } from './schema'

/** Clients with their money and running campaigns, ready to be filtered like a table. */
function clientView(db: Database, id?: string) {
  const ofClient = id === undefined ? undefined : eq(campaigns.clientId, id)

  // deleted campaigns count here: their money was still spent and earned
  const flow = db
    .select({
      clientId: campaigns.clientId,
      spend: spendSum.as('spend'),
      revenue: revenueSum.as('net_revenue'),
    })
    .from(transactions)
    .innerJoin(campaigns, eq(campaigns.id, transactions.campaignId))
    .where(ofClient)
    .groupBy(campaigns.clientId)
    .as('flow')

  const running = db
    .select({ clientId: campaigns.clientId, total: count().as('running_total') })
    .from(campaigns)
    .where(and(isNull(campaigns.deletedAt), eq(campaigns.status, 'active'), ofClient))
    .groupBy(campaigns.clientId)
    .as('running')

  return db
    .select({
      id: clients.id,
      name: clients.name,
      industry: clients.industry,
      country: clients.country,
      contactName: clients.contactName,
      contactEmail: clients.contactEmail,
      createdAt: clients.createdAt,
      activeCampaigns: sql<number>`coalesce(${running.total}, 0)`.as('active_campaigns'),
      spend: asMoney(sql`${flow.spend}`).as('client_spend'),
      revenue: asMoney(sql`${flow.revenue}`).as('client_revenue'),
      roi: sql<
        number | null
      >`(${flow.revenue} - ${flow.spend}) * 1.0 / nullif(${flow.spend}, 0)`.as('roi'),
      position: sql<number>`${clients}.rowid`.as('position'),
    })
    .from(clients)
    .leftJoin(flow, eq(flow.clientId, clients.id))
    .leftJoin(running, eq(running.clientId, clients.id))
    .where(id === undefined ? undefined : eq(clients.id, id))
    .as('client')
}

export async function listClients(db: Database, query: ClientQuery): Promise<ClientList> {
  const view = clientView(db)

  const matches = and(
    isOneOf(view.industry, query.industry),
    isOneOf(view.country, query.country),
    isWithin(view.spend, query.min && toCents(query.min), query.max && toCents(query.max)),
    query.active && sql`${view.activeCampaigns} > 0`,
    query.q
      ? contains(
          query.q,
          view.name,
          view.industry,
          view.country,
          view.contactName,
          view.contactEmail,
        )
      : undefined,
  )

  const sortColumns = {
    name: view.name,
    industry: view.industry,
    country: view.country,
    contact: view.contactName,
    active: view.activeCampaigns,
    spend: view.spend,
    balance: sql`${view.revenue} - ${view.spend}`,
    revenue: view.revenue,
    roi: view.roi,
  } satisfies Record<ClientQuery['sort'], unknown>

  const { limit, offset } = pageOf(query)
  const [rows, [summary]] = await db.batch([
    db
      .select()
      .from(view)
      .where(matches)
      .orderBy(direction(query.order)(sortColumns[query.sort]), desc(view.position))
      .limit(limit)
      .offset(offset),
    db
      .select({
        total: count(),
        spend: asMoney(sql`sum(${view.spend})`),
        revenue: asMoney(sql`sum(${view.revenue})`),
      })
      .from(view)
      .where(matches),
  ])
  const { total = 0, spend = 0, revenue = 0 } = summary ?? {}
  return { items: rows.map((row) => clientSchema.parse(row)), total, totals: { spend, revenue } }
}

export async function getClient(db: Database, id: string): Promise<Client | null> {
  const [row] = await db.select().from(clientView(db, id))
  return row ? clientSchema.parse(row) : null
}

/** Runs a write and explains a taken name as a form error. The unique index is the only check. */
async function save(write: Promise<unknown>) {
  try {
    await write
  } catch (error) {
    if (brokenConstraint(error) !== 'unique') throw error
    const message = 'A client with this name already exists'
    throw conflict(message, { name: message })
  }
}

export async function createClient(db: Database, input: ClientInput) {
  const id = crypto.randomUUID()
  await save(db.insert(clients).values({ ...input, id, createdAt: today() }))
  return getClient(db, id)
}

/** `null` when there is no such client. */
export async function updateClient(db: Database, id: string, input: ClientInput) {
  await save(db.update(clients).set(input).where(eq(clients.id, id)))
  return getClient(db, id)
}

export const clientOptions = (db: Database): Promise<Option[]> =>
  db
    .select({ id: clients.id, name: clients.name, hint: clients.industry })
    .from(clients)
    .orderBy(sql`${clients.name} collate nocase`)
    .execute()

/** Values that exist in the data, for the filter lists. */
export async function clientFacets(db: Database): Promise<ClientFacets> {
  const [industries, countries] = await db.batch([
    db.selectDistinct({ value: clients.industry }).from(clients).orderBy(asc(clients.industry)),
    db.selectDistinct({ value: clients.country }).from(clients).orderBy(asc(clients.country)),
  ])
  return {
    industries: industries.map(({ value }) => value),
    countries: countries.map(({ value }) => value),
  }
}
