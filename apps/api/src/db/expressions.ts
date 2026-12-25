import type { Order } from '@adledger/schemas'
import { and, asc, desc, gte, lte, sql, type Column, type SQL } from 'drizzle-orm'
import { transactions } from './schema'

type Expression = Column | SQL | SQL.Aliased

/* ---------- conditions; `undefined` means "no filter" and is skipped by `and()` ---------- */

/** The list travels as one JSON parameter: D1 allows only 100 parameters per query. */
export const isOneOf = (value: Expression, list: readonly string[] | undefined) =>
  list && sql`${value} in (select value from json_each(${JSON.stringify(list)}))`

export const isWithin = (value: Expression, min?: number | string, max?: number | string) =>
  and(
    min === undefined ? undefined : gte(value as SQL, min),
    max === undefined ? undefined : lte(value as SQL, max),
  )

/** Case-insensitive "contains" in any of the fields. */
export const contains = (q: string, ...fields: Expression[]) =>
  sql`(${sql.join(
    fields.map((field) => sql`instr(lower(${field}), lower(${q})) > 0`),
    sql` or `,
  )})`

/* ---------- money ---------- */

const { amount, type } = transactions

/** Cents out of SQL become dollars, like the column itself. */
export const asMoney = (expression: SQL) => sql`coalesce(${expression}, 0)`.mapWith(amount)

export const spendSum = sql`sum(${amount}) filter (where ${type} = 'spend')`
export const refundSum = sql`sum(${amount}) filter (where ${type} = 'refund')`
export const grossRevenueSum = sql`sum(${amount}) filter (where ${type} = 'revenue')`
/** Refunds are taken out of revenue, as in `netRevenue`. */
export const revenueSum = sql`sum(case ${type} when 'revenue' then ${amount} when 'refund' then -${amount} end)`

/* ---------- order and pages ---------- */

export const direction = (order: Order) => (order === 'asc' ? asc : desc)

export const pageOf = ({ page, pageSize }: { page: number; pageSize: number }) => ({
  limit: pageSize,
  offset: (page - 1) * pageSize,
})
