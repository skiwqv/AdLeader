import { diffDays } from '@adledger/schemas'

const LOCALE = 'en-US'
const MINUS = '−'

export const CURRENCIES = {
  USD: { symbol: '$', rate: 1 },
  EUR: { symbol: '€', rate: 0.9 },
  GBP: { symbol: '£', rate: 0.78 },
} as const // sample rates for the demo
export type Currency = keyof typeof CURRENCIES

export type MoneyStyle = 'whole' | 'exact' | 'compact'
const MONEY_OPTIONS: Record<MoneyStyle, Intl.NumberFormatOptions> = {
  whole: { maximumFractionDigits: 0, minimumFractionDigits: 0 },
  exact: { maximumFractionDigits: 2, minimumFractionDigits: 2 },
  compact: { maximumFractionDigits: 1, minimumFractionDigits: 0, notation: 'compact' },
}

const cache = new Map<string, Intl.NumberFormat>()
function moneyFormat(currency: Currency, style: MoneyStyle) {
  const key = currency + style
  const format =
    cache.get(key) ??
    new Intl.NumberFormat(LOCALE, { style: 'currency', currency, ...MONEY_OPTIONS[style] })
  cache.set(key, format)
  return format
}

/** Amounts are stored in USD and converted only for display. */
export const formatMoney = (usd: number, currency: Currency = 'USD', style: MoneyStyle = 'whole') =>
  moneyFormat(currency, style)
    .format(usd * CURRENCIES[currency].rate)
    .replace('-', MINUS)

const numberFormat = new Intl.NumberFormat(LOCALE)
export const formatNumber = (value: number) => numberFormat.format(value)

export const formatPercent = (ratio: number | null, digits = 0) =>
  ratio === null || !Number.isFinite(ratio)
    ? 'n/a'
    : `${(ratio * 100).toFixed(digits).replace('-', MINUS)}%`

const dayFormat = new Intl.DateTimeFormat(LOCALE, {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})
export function formatDay(date: string, withYear = false) {
  const text = dayFormat.format(new Date(date))
  return withYear ? `${text}, ${date.slice(0, 4)}` : text
}

export const formatDayRange = (from: string, to: string) =>
  `${formatDay(from, from.slice(0, 4) !== to.slice(0, 4))} – ${formatDay(to, true)}`

export const pluralize = (count: number, one: string, many = `${one}s`) =>
  `${formatNumber(count)} ${count === 1 ? one : many}`

export const formatDuration = (from: string, to: string) => pluralize(diffDays(from, to) + 1, 'day')
