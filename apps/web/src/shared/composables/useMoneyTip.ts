import { roi } from '@adledger/schemas'
import type { TipContent } from '@/shared/ui/tooltip'
import { formatPercent } from '@/shared/lib/format'
import { useMoney } from './useMoney'

/** The same spend / revenue / net / ROI tooltip wherever the two are drawn as bars. */
export function useMoneyTip() {
  const { money } = useMoney()
  return (title: string, spend: number, revenue: number): TipContent => ({
    title,
    rows: [
      { label: 'Revenue', value: money(revenue), color: 'var(--rev)' },
      { label: 'Spend', value: money(spend), color: 'var(--spend)' },
      { label: 'Net', value: money(revenue - spend) },
      { label: 'ROI', value: formatPercent(roi(spend, revenue), 1) },
    ],
  })
}
