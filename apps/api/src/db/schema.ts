import type { CampaignStatus, Channel, Role, TransactionType } from '@adledger/schemas'
import { sql } from 'drizzle-orm'
import { customType, index, integer, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core'

export const toCents = (dollars: number) => Math.round(dollars * 100)

/** Dollars in the code, whole cents in the database: sums stay exact. */
const money = customType<{ data: number; driverData: number }>({
  dataType: () => 'integer',
  toDriver: toCents,
  fromDriver: (cents) => cents / 100,
})

export const users = sqliteTable('users', {
  id: text().primaryKey(),
  email: text().notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  role: text().$type<Role>().notNull(),
  createdAt: text('created_at').notNull(),
})

export const clients = sqliteTable(
  'clients',
  {
    id: text().primaryKey(),
    name: text().notNull(),
    industry: text().notNull(),
    country: text().notNull(),
    contactName: text('contact_name').notNull(),
    contactEmail: text('contact_email').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('clients_name_unique').on(sql`lower(${t.name})`)],
)

export const campaigns = sqliteTable(
  'campaigns',
  {
    id: text().primaryKey(),
    clientId: text('client_id')
      .notNull()
      .references(() => clients.id),
    name: text().notNull(),
    channels: text({ mode: 'json' }).$type<Channel[]>().notNull(),
    status: text().$type<CampaignStatus>().notNull(),
    budget: money().notNull(),
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    /** Deleting only hides a campaign: its transactions stay in the ledger. */
    deletedAt: text('deleted_at'),
  },
  (t) => [index('campaigns_client_id').on(t.clientId)],
)

export const transactions = sqliteTable(
  'transactions',
  {
    id: integer().primaryKey(),
    campaignId: text('campaign_id')
      .notNull()
      .references(() => campaigns.id),
    channel: text().$type<Channel>().notNull(),
    type: text().$type<TransactionType>().notNull(),
    amount: money().notNull(),
    date: text().notNull(),
    note: text().notNull(),
  },
  (t) => [
    index('transactions_date').on(t.date),
    index('transactions_campaign_id').on(t.campaignId),
  ],
)

/** One row: the day the demo data was made for. */
export const demoState = sqliteTable('demo_state', {
  id: integer().primaryKey(),
  date: text().notNull(),
})
