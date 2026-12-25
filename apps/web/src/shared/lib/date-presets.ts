import { addDays, type Period } from '@adledger/schemas'

export interface DatePreset extends Period {
  label: string
}

const monthStart = (date: string) => `${date.slice(0, 8)}01`

export function pastPresets(today: string): DatePreset[] {
  const lastMonthEnd = addDays(monthStart(today), -1)
  return [
    { label: 'Last 7 days', from: addDays(today, -6), to: today },
    { label: 'Last 30 days', from: addDays(today, -29), to: today },
    { label: 'Last 90 days', from: addDays(today, -89), to: today },
    { label: 'This month', from: monthStart(today), to: today },
    { label: 'Last month', from: monthStart(lastMonthEnd), to: lastMonthEnd },
    { label: 'This year', from: `${today.slice(0, 4)}-01-01`, to: today },
  ]
}

export const lengthPresets = (from: string, lengths: number[]): DatePreset[] =>
  lengths.map((days) => ({ label: `${days} days`, from, to: addDays(from, days - 1) }))
