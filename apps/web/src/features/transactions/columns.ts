import type { TransactionQuery } from '@adledger/schemas'
import type { ListColumn } from '@/shared/list/columns'

export const TRANSACTION_COLUMNS: ListColumn<TransactionQuery['sort']>[] = [
  { id: 'date', name: 'Date', size: 130, compactSize: 112, isDescFirst: true },
  { id: 'id', name: 'Number', size: 100, isHiddenByDefault: true, isDescFirst: true },
  { id: 'client', name: 'Client', size: 185, compactSize: 152 },
  { id: 'campaign', name: 'Campaign', size: 180, compactSize: 142 },
  { id: 'channel', name: 'Channel', size: 125, compactSize: 100 },
  { id: 'type', name: 'Type', size: 105, compactSize: 96 },
  {
    id: 'amount',
    name: 'Amount',
    size: 255,
    compactSize: 118,
    align: 'center',
    isDescFirst: true,
  },
  { id: 'note', name: 'Note', size: 160, isMuted: true },
]
