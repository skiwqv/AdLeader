import { describe, expect, it } from 'vitest'
import {
  formatDay,
  formatDayRange,
  formatDuration,
  formatMoney,
  formatPercent,
  pluralize,
} from './format'

describe('formatMoney', () => {
  it('shows whole, exact and compact amounts', () => {
    expect(formatMoney(1234.5)).toBe('$1,235')
    expect(formatMoney(1234.5, 'USD', 'exact')).toBe('$1,234.50')
    expect(formatMoney(1_250_000, 'USD', 'compact')).toBe('$1.3M')
  })

  it('converts to the display currency', () => {
    expect(formatMoney(100, 'EUR')).toBe('€90')
    expect(formatMoney(100, 'GBP', 'exact')).toBe('£78.00')
  })

  it('uses a real minus sign', () => {
    expect(formatMoney(-20)).toBe('−$20')
  })
})

it('formats ratios as percent', () => {
  expect(formatPercent(0.5)).toBe('50%')
  expect(formatPercent(-0.1234, 1)).toBe('−12.3%')
  expect(formatPercent(null)).toBe('n/a')
})

it('formats dates without shifting them by the time zone', () => {
  expect(formatDay('2026-01-01')).toBe('Jan 1')
  expect(formatDayRange('2026-01-01', '2026-01-31')).toBe('Jan 1 – Jan 31, 2026')
  expect(formatDayRange('2025-12-31', '2026-01-01')).toBe('Dec 31, 2025 – Jan 1, 2026')
  expect(formatDuration('2026-01-01', '2026-01-01')).toBe('1 day')
})

it('picks singular and plural', () => {
  expect(pluralize(1, 'row')).toBe('1 row')
  expect(pluralize(2000, 'row')).toBe('2,000 rows')
})
