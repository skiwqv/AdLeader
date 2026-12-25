import {
  addDays,
  channelSchema,
  diffDays,
  eachDay,
  roi,
  type ChannelStats,
  type Period,
  type PeriodStats,
  type StatsSummary,
  type Timeseries,
  type TimeseriesQuery,
  type TopClients,
} from '@adledger/schemas'
import { and, count, desc, eq, gte, isNull, lte, sql } from 'drizzle-orm'
import type { Database } from './client'
import { asMoney, isWithin, revenueSum, spendSum } from './expressions'
import { campaigns, clients, transactions } from './schema'

const flow = { spend: asMoney(spendSum), revenue: asMoney(revenueSum) }
const inPeriod = ({ from, to }: Period) => isWithin(transactions.date, from, to)

export async function summary(db: Database, { from, to }: Period): Promise<StatsSummary> {
  const length = diffDays(from, to) + 1
  const previous = { from: addDays(from, -length), to: addDays(from, -1) }

  const moneyIn = (period: Period) =>
    db
      .select({ ...flow, transactions: count() })
      .from(transactions)
      .where(inPeriod(period))
  // campaigns running on the last day of the period, also those that have finished since
  const runningOn = (day: string) =>
    db
      .select({ total: count() })
      .from(campaigns)
      .where(
        and(
          isNull(campaigns.deletedAt),
          sql`${campaigns.status} in ('active', 'done')`,
          lte(campaigns.startDate, day),
          gte(campaigns.endDate, day),
        ),
      )

  const [money, running, moneyBefore, runningBefore] = await db.batch([
    moneyIn({ from, to }),
    runningOn(to),
    moneyIn(previous),
    runningOn(previous.to),
  ])

  const toStats = (
    [row]: { spend: number; revenue: number; transactions: number }[],
    [active]: { total: number }[],
  ): PeriodStats => {
    const { spend = 0, revenue = 0, transactions = 0 } = row ?? {}
    return {
      spend,
      revenue,
      transactions,
      roi: roi(spend, revenue),
      activeCampaigns: active?.total ?? 0,
    }
  }
  return { current: toStats(money, running), previous: toStats(moneyBefore, runningBefore) }
}

/** One point per day, days without transactions included. */
export async function timeseries(
  db: Database,
  { campaignId, ...period }: TimeseriesQuery,
): Promise<Timeseries> {
  const rows = await db
    .select({ date: transactions.date, ...flow })
    .from(transactions)
    .where(and(inPeriod(period), campaignId ? eq(transactions.campaignId, campaignId) : undefined))
    .groupBy(transactions.date)
  const byDate = new Map(rows.map((row) => [row.date, row]))
  return eachDay(period.from, period.to).map(
    (date) => byDate.get(date) ?? { date, spend: 0, revenue: 0 },
  )
}

export async function byChannel(db: Database, period: Period): Promise<ChannelStats> {
  const rows = await db
    .select({ channel: transactions.channel, ...flow })
    .from(transactions)
    .where(inPeriod(period))
    .groupBy(transactions.channel)
  return channelSchema.options.map(
    (channel) => rows.find((row) => row.channel === channel) ?? { channel, spend: 0, revenue: 0 },
  )
}

export const topClients = (db: Database, period: Period, limit = 5): Promise<TopClients> =>
  db
    .select({ id: clients.id, name: clients.name, ...flow })
    .from(transactions)
    .innerJoin(campaigns, eq(campaigns.id, transactions.campaignId))
    .innerJoin(clients, eq(clients.id, campaigns.clientId))
    .where(inPeriod(period))
    .groupBy(clients.id)
    .orderBy(desc(spendSum))
    .limit(limit)
    .execute()
