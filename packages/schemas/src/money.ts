import type { TransactionType } from './transactions'

export interface Flow {
  spend: number
  revenue: number
  refund: number
}

/** ROI over net revenue; `null` when nothing was spent. */
export const roi = (spend: number, netRevenue: number): number | null =>
  spend > 0 ? (netRevenue - spend) / spend : null

export function sumFlow(items: Iterable<{ type: TransactionType; amount: number }>): Flow {
  const flow: Flow = { spend: 0, revenue: 0, refund: 0 }
  for (const { type, amount } of items) flow[type] += amount
  return flow
}

/** Refunds are taken out of revenue, not added to spend. */
export const netRevenue = (flow: Flow): number => flow.revenue - flow.refund
