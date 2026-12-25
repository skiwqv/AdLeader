import { describe, expect, it } from 'vitest'
import { resolvePeriod } from './composables/usePeriod'
import { change } from './lib/change'

describe('resolvePeriod', () => {
  const now = '2026-12-25'
  const last30 = { from: '2026-11-26', to: now, preset: '30' }

  it('defaults to the last 30 days, today included', () => {
    expect(resolvePeriod({}, now)).toEqual(last30)
  })

  it('reads a preset and a custom range', () => {
    expect(resolvePeriod({ period: '7' }, now)).toEqual({
      from: '2026-12-19',
      to: now,
      preset: '7',
    })
    expect(resolvePeriod({ from: '2026-01-01', to: '2026-01-31', period: '7' }, now)).toEqual({
      from: '2026-01-01',
      to: '2026-01-31',
    })
  })

  it.each([
    { period: '365' },
    { from: '2026-02-30', to: '2026-03-01' },
    { from: '2026-03-02', to: '2026-03-01' },
    { from: '2026-03-02' },
  ])('falls back on a broken link: %j', (query) => {
    expect(resolvePeriod(query, now)).toEqual(last30)
  })
})

describe('change', () => {
  it('compares amounts in percent and ratios in points', () => {
    expect(change(120, 100, 'percent')).toBe(20)
    expect(change(0.55, 0.6, 'points')).toBe(-5)
  })

  it('keeps the direction when the previous value was a loss', () => {
    expect(change(-50, -100, 'percent')).toBe(50)
  })

  it('has nothing to say without a base', () => {
    expect(change(100, 0, 'percent')).toBeNull()
    expect(change(null, 0.5, 'points')).toBeNull()
  })
})
