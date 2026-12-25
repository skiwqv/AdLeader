import {
  createDirectory,
  createSeed,
  type CampaignRow,
  type ClientRow,
  type TransactionRow,
} from '@adledger/demo'
import { DEMO_ACCOUNTS, diffDays, roleSchema } from '@adledger/schemas'
import { getTableColumns, getTableName, type Table } from 'drizzle-orm'
import { hashPassword } from '../lib/password'
import { campaigns, clients, demoState, transactions, users } from './schema'

/**
 * Demo data as plain SQL text. The seed script writes it to a file for `wrangler d1 execute`,
 * the nightly reset and the tests run it directly. Only generated data goes through here,
 * never anything a visitor typed.
 */

/** D1 accepts statements up to 100 KB. */
const ROWS_PER_INSERT = 500

const literal = (value: string | number | null) => {
  if (value === null) return 'null'
  return typeof value === 'number' ? String(value) : `'${value.replace(/'/g, "''")}'`
}

/** Inserts rows, or overwrites those with the same id. */
function upsert(table: Table, rows: readonly object[]): string[] {
  const columns = Object.entries(getTableColumns(table))
  const names = columns.map(([, column]) => column.name)
  const update = names.filter((name) => name !== 'id').map((name) => `${name} = excluded.${name}`)
  const toValues = (row: object) => {
    const fields = new Map<string, unknown>(Object.entries(row))
    const values = columns.map(([key, column]) =>
      literal(
        fields.has(key) ? (column.mapToDriverValue(fields.get(key)) as string | number) : null,
      ),
    )
    return `(${values.join(',')})`
  }

  const name = getTableName(table)
  return Array.from({ length: Math.ceil(rows.length / ROWS_PER_INSERT) }, (_, i) => {
    const chunk = rows.slice(i * ROWS_PER_INSERT, (i + 1) * ROWS_PER_INSERT)
    return `insert into ${name} (${names.join(',')}) values ${chunk.map(toValues).join(',')} on conflict (id) do update set ${update.join(',')}`
  })
}

const upsertDirectory = (rows: { clients: ClientRow[]; campaigns: CampaignRow[] }) => [
  ...upsert(clients, rows.clients),
  ...upsert(campaigns, rows.campaigns),
]
const upsertTransactions = (rows: TransactionRow[]) => upsert(transactions, rows)
const rememberDate = (date: string) => upsert(demoState, [{ id: 1, date }])

/** Fills an empty or an old database. */
export async function seedStatements(today: string, campaignCount?: number): Promise<string[]> {
  const seed = createSeed(today, campaignCount)
  const accounts = await Promise.all(
    roleSchema.options.map(async (role) => ({
      id: role,
      role,
      email: DEMO_ACCOUNTS[role].email,
      passwordHash: await hashPassword(DEMO_ACCOUNTS[role].password),
      createdAt: today,
    })),
  )
  return [
    // children first, because of the foreign keys
    ...['transactions', 'campaigns', 'clients', 'users'].map((name) => `delete from ${name}`),
    ...upsert(users, accounts),
    ...upsertDirectory(seed),
    ...upsertTransactions(seed.transactions),
    ...rememberDate(today),
  ]
}

/**
 * Undoes what visitors changed and moves all dates up to today, so "last 30 days" is never empty.
 * Visitors can't touch transactions, so those only get new dates. Writing all 20,000 again every
 * night would eat most of the free daily limit.
 */
export function resetStatements(seededFor: string, today: string, campaignCount?: number) {
  const directory = createDirectory(today, campaignCount)
  const isExtra = (rows: { id: string }[]) =>
    `id not in (${rows.map(({ id }) => literal(id)).join(',')})`
  const days = diffDays(seededFor, today)
  return [
    // frees all names: a visitor may have given one client's name to another
    'update clients set name = id',
    ...upsertDirectory(directory),
    `delete from campaigns where ${isExtra(directory.campaigns)}`,
    `delete from clients where ${isExtra(directory.clients)}`,
    ...(days ? [`update transactions set date = date(date, '${days} days')`] : []),
    ...rememberDate(today),
  ]
}

export async function resetDemo(d1: D1Database, today: string) {
  const seededFor = await d1.prepare('select date from demo_state').first<string>('date')
  if (!seededFor) throw new Error('No demo data yet: run the seed first')
  // a batch is one transaction: visitors never see a half-reset database
  await d1.batch(resetStatements(seededFor, today).map((statement) => d1.prepare(statement)))
}
