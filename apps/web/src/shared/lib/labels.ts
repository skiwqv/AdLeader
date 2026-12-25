import type { CampaignStatus, Channel, Role, TransactionType } from '@adledger/schemas'

export const CHANNEL_LABELS: Record<Channel, string> = {
  google: 'Google',
  meta: 'Meta',
  tiktok: 'TikTok',
  display: 'Display',
}

export const STATUS_LABELS: Record<CampaignStatus, string> = {
  active: 'Active',
  paused: 'Paused',
  draft: 'Draft',
  done: 'Completed',
}

export const TYPE_LABELS: Record<TransactionType, string> = {
  spend: 'Spend',
  revenue: 'Revenue',
  refund: 'Refund',
}
export const TYPE_COLORS: Record<TransactionType, string> = {
  spend: 'var(--spend)',
  revenue: 'var(--rev)',
  refund: 'var(--refund)',
}

export const ROLE_LABELS: Record<Role, { name: string; hint: string }> = {
  admin: { name: 'Admin', hint: 'Full access' },
  viewer: { name: 'Viewer', hint: 'Read-only' },
}

export const toOptions = <K extends string>(labels: Record<K, string>) =>
  (Object.entries(labels) as [K, string][]).map(([id, name]) => ({ id, name }))
