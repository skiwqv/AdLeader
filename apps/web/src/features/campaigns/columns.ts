import type { CampaignQuery } from '@adledger/schemas'
import type { ListColumn } from '@/shared/list/columns'

export const CAMPAIGN_COLUMNS: ListColumn<CampaignQuery['sort']>[] = [
  { id: 'name', name: 'Campaign', size: 185 },
  { id: 'client', name: 'Client', size: 170 },
  { id: 'status', name: 'Status', size: 125 },
  { id: 'channels', name: 'Channels', size: 175 },
  { id: 'dates', name: 'Dates', size: 210, isDescFirst: true },
  { id: 'budget', name: 'Budget', size: 280, isDescFirst: true },
]
