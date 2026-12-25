import type { Transaction, TransactionList, TransactionQuery } from '@adledger/schemas'
import { and, count, desc, eq, inArray, or, sql } from 'drizzle-orm'
import type { Database } from './client'
import {
  asMoney,
  contains,
  direction,
  grossRevenueSum,
  isOneOf,
  isWithin,
  pageOf,
  refundSum,
  spendSum,
} from './expressions'
import { campaigns, clients, transactions } from './schema'

const campaignName = sql<string>`iif(${campaigns.deletedAt} is null, ${campaigns.name}, 'Deleted campaign')`

const columns = {
  id: transactions.id,
  campaignId: transactions.campaignId,
  campaignName,
  clientId: campaigns.clientId,
  clientName: clients.name,
  channel: transactions.channel,
  type: transactions.type,
  amount: transactions.amount,
  date: transactions.date,
  note: transactions.note,
}

const sortColumns = {
  date: transactions.date,
  id: transactions.id,
  client: clients.name,
  campaign: campaignName,
  channel: transactions.channel,
  type: transactions.type,
  amount: transactions.amount,
  note: transactions.note,
} satisfies Record<TransactionQuery['sort'], unknown>

/** Names are matched through subqueries, so totals never join 20,000 rows with their campaigns. */
function matches(db: Database, query: TransactionQuery) {
  const campaignIds = () =>
    db
      .select({ id: campaigns.id })
      .from(campaigns)
      .innerJoin(clients, eq(clients.id, campaigns.clientId))

  return and(
    query.type && eq(transactions.type, query.type),
    isOneOf(transactions.channel, query.channel),
    isOneOf(transactions.campaignId, query.campaignId),
    query.clientId &&
      inArray(
        transactions.campaignId,
        campaignIds().where(isOneOf(campaigns.clientId, query.clientId)),
      ),
    isWithin(transactions.date, query.from, query.to),
    isWithin(transactions.amount, query.min, query.max),
    query.q
      ? or(
          contains(query.q, transactions.id, transactions.note),
          inArray(
            transactions.campaignId,
            campaignIds().where(contains(query.q, campaignName, clients.name)),
          ),
        )
      : undefined,
  )
}

const selectRows = (db: Database, query: TransactionQuery) =>
  db
    .select(columns)
    .from(transactions)
    .innerJoin(campaigns, eq(campaigns.id, transactions.campaignId))
    .innerJoin(clients, eq(clients.id, campaigns.clientId))
    .where(matches(db, query))
    .orderBy(direction(query.order)(sortColumns[query.sort]), desc(transactions.id))

export async function listTransactions(
  db: Database,
  query: TransactionQuery,
): Promise<TransactionList> {
  const { limit, offset } = pageOf(query)
  const [items, [summary]] = await db.batch([
    selectRows(db, query).limit(limit).offset(offset),
    db
      .select({
        total: count(),
        spend: asMoney(spendSum),
        revenue: asMoney(grossRevenueSum),
        refund: asMoney(refundSum),
      })
      .from(transactions)
      .where(matches(db, query)),
  ])
  const { total = 0, spend = 0, revenue = 0, refund = 0 } = summary ?? {}
  return { items, total, totals: { spend, revenue, refund } }
}

/** Every row of the filter, for the CSV. */
export const allTransactions = (db: Database, query: TransactionQuery): Promise<Transaction[]> =>
  selectRows(db, query).execute()
