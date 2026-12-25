import type { ClientQuery } from '@adledger/schemas'
import type { ListColumn } from '@/shared/list/columns'

export const CLIENT_COLUMNS: ListColumn<ClientQuery['sort']>[] = [
  { id: 'name', name: 'Client', size: 210 },
  { id: 'industry', name: 'Industry', size: 140 },
  { id: 'country', name: 'Country', size: 140 },
  { id: 'contact', name: 'Contact', size: 300, isHiddenByDefault: true },
  { id: 'active', name: 'Active', size: 112, align: 'right', isDescFirst: true },
  { id: 'spend', name: 'Spend', size: 120, align: 'right', isDescFirst: true },
  { id: 'balance', name: 'Spend vs revenue', size: 230, align: 'center', isDescFirst: true },
  { id: 'revenue', name: 'Revenue', size: 120, align: 'right', isDescFirst: true },
  { id: 'roi', name: 'ROI', size: 90, align: 'right', isDescFirst: true },
]
