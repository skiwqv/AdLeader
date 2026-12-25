import {
  addDays,
  channelSchema,
  diffDays,
  weekday,
  type CampaignInput,
  type CampaignStatus,
  type Channel,
  type ClientInput,
  type Transaction,
  type TransactionType,
} from '@adledger/schemas'
import { COMPANIES } from './companies'
import { createRandom } from './random'

export type ClientRow = ClientInput & { id: string; createdAt: string }
export type CampaignRow = CampaignInput & { id: string }
export type TransactionRow = Omit<Transaction, 'campaignName' | 'clientName'>

const PEOPLE = [
  'Hanna Weiss',
  'Marek Nowak',
  'Olena Tkach',
  'Tom Ashby',
  'Lucie Moreau',
  'Jan Dvorak',
  'Ingrid Dahl',
  'Paolo Ricci',
  'Sofia Lind',
  'Daria Melnyk',
  'Peter Voss',
  'Emma Doyle',
]
const THEMES = [
  'Winter sale',
  'Collection launch',
  'Cart retargeting',
  'Brand awareness',
  'Brand search',
  'New customers',
  'Newsletter signups',
  'Summer season',
  'Black Friday',
  'App installs',
  'Local sales',
  'Video reviews',
  'Win-back',
  'Holiday bundles',
  'Free trial',
  'Autumn catalog',
]
const SUFFIXES = ['Q1', 'Q2', 'Q3', 'Q4', 'EU', 'Nordics']
const NOTES: Record<TransactionType, string[]> = {
  spend: [
    'Impressions charge',
    'Clicks charge',
    'Video promotion',
    'Daily budget charge',
    'Auction adjustment',
  ],
  revenue: ['Order payment', 'Landing page sales', 'Qualified lead', 'Promo code sales'],
  refund: ['Cancelled order', 'Invalid clicks', 'Invoice correction'],
}
const FALLBACK_CHANNELS: Channel[] = ['google', 'google', 'meta', 'meta', 'tiktok', 'display']

const SEED = 20261225

/**
 * Clients and campaigns alone. All dates count from `today` and nothing else depends on it,
 * so another day gives the same companies and campaigns, only moved in time.
 */
export function createDirectory(
  today: string,
  campaignCount = 300,
  random = createRandom(SEED),
): { clients: ClientRow[]; campaigns: CampaignRow[] } {
  const weights: number[] = []
  const clients = COMPANIES.map(([name, industry, country], i): ClientRow => {
    weights.push(0.35 + random.next() * random.next() * 3)
    return {
      id: `c${i + 1}`,
      name,
      industry,
      country,
      contactName: PEOPLE[i % PEOPLE.length] ?? '',
      contactEmail: `ads@${name.toLowerCase().replace(/[^a-z]+/g, '')}.example`,
      createdAt: addDays(today, -random.int(380, 1400)),
    }
  })

  const statusOf = (startDate: string, endDate: string): CampaignStatus => {
    if (startDate > today) return 'draft'
    if (endDate < today) return 'done'
    return random.chance(0.16) ? 'paused' : random.chance(0.04) ? 'draft' : 'active'
  }

  const campaigns = Array.from({ length: campaignCount }, (_, i): CampaignRow => {
    // every client gets at least one campaign
    const clientIndex = i < clients.length ? i : random.int(0, clients.length - 1)
    // the agency grows, so recent campaigns are more frequent
    const startDate = addDays(today, 14 - Math.floor(random.next() ** 1.3 * 345))
    const endDate = addDays(startDate, random.int(40, 165))
    const channels = channelSchema.options.filter(() => random.chance(0.32))
    return {
      id: `k${i + 1}`,
      clientId: `c${clientIndex + 1}`,
      name: random.pick(THEMES) + (random.chance(0.45) ? ` ${random.pick(SUFFIXES)}` : ''),
      channels: channels.length ? channels : [random.pick(FALLBACK_CHANNELS)],
      budget: Math.max(3000, Math.round(random.int(6, 48) * (weights[clientIndex] ?? 1)) * 1000),
      startDate,
      endDate,
      status: statusOf(startDate, endDate),
    }
  })

  return { clients, campaigns }
}

export function createSeed(today: string, campaignCount?: number) {
  const random = createRandom(SEED)
  const { clients, campaigns } = createDirectory(today, campaignCount, random)

  const transactionsOf = (campaign: CampaignRow): Omit<TransactionRow, 'id'>[] => {
    if (campaign.status === 'draft') return []
    const { startDate, endDate } = campaign
    const lastDay = endDate < today ? endDate : today
    const ran = diffDays(startDate, lastDay) * (campaign.status === 'paused' ? 0.8 : 1)
    const elapsed = Math.max(1, Math.round(ran))
    const pacing = 0.72 + random.next() * 0.42
    const returnOnSpend = 1.05 + random.next() * 1.1

    const drafts = Array.from({ length: Math.round(elapsed * 0.92) + 6 }, (_, i) => {
      let date = addDays(startDate, random.int(0, elapsed))
      const isWeekend = weekday(date) % 6 === 0
      if (isWeekend && random.chance(0.45) && addDays(date, -2) >= startDate)
        date = addDays(date, -2)
      const roll = random.next()
      const type: TransactionType =
        i === 0 || roll < 0.54 ? 'spend' : roll < 0.95 ? 'revenue' : 'refund'
      return { date: date > today ? today : date, type, weight: 0.3 + random.next() * 1.2 }
    })

    const spendWeight = drafts.reduce((sum, d) => sum + (d.type === 'spend' ? d.weight : 0), 0)
    const planned = campaign.budget * Math.min(1, elapsed / diffDays(startDate, endDate)) * pacing
    const unit = planned / spendWeight
    const factor = { spend: 1, revenue: returnOnSpend * 1.32, refund: 0.4 }

    return drafts.map(({ date, type, weight }) => ({
      campaignId: campaign.id,
      clientId: campaign.clientId,
      channel: random.pick(campaign.channels),
      type,
      amount: Math.max(4, Math.round(unit * weight * factor[type] * 100) / 100),
      date,
      note: random.pick(NOTES[type]),
    }))
  }

  const transactions = campaigns
    .flatMap(transactionsOf)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((row, i): TransactionRow => ({ id: 100_001 + i, ...row }))

  return { clients, campaigns, transactions }
}
