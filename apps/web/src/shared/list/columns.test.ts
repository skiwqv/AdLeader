import { describe, expect, it } from 'vitest'
import { fitWidths, restoreOrder } from './columns'

describe('fitWidths', () => {
  const columns = [
    { id: 'a', width: 100 },
    { id: 'b', width: 300 },
  ]

  it('stretches columns in proportion', () => {
    expect(fitWidths(columns, 800)).toEqual({ a: 200, b: 600 })
  })

  it('never squeezes them below their size', () => {
    expect(fitWidths(columns, 200)).toEqual({ a: 100, b: 300 })
  })
})

describe('restoreOrder', () => {
  const ids = ['a', 'b', 'c']

  it('keeps a saved order', () => {
    expect(restoreOrder(['c', 'a', 'b'], ids)).toEqual(['c', 'a', 'b'])
  })

  it.each([[null], [['a', 'b']], [['a', 'b', 'old']], [['a', 'a', 'b']]])(
    'ignores outdated or broken storage: %j',
    (stored) => {
      expect(restoreOrder(stored, ids)).toEqual(ids)
    },
  )
})
