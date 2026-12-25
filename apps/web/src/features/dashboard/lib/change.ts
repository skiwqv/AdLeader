/** Change against the previous period, rounded to 0.1; `null` when there is nothing to compare with. */
export function change(
  current: number | null,
  previous: number | null,
  unit: 'percent' | 'points',
): number | null {
  if (current === null || previous === null) return null
  if (unit === 'percent' && previous === 0) return null
  const diff = unit === 'points' ? current - previous : (current - previous) / Math.abs(previous)
  return Math.round(diff * 1000) / 10
}
