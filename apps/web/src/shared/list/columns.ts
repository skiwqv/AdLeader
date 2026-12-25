/** Describes a column; cells are rendered by the page through the `cell-<id>` slot. */
export interface ListColumn<TSort extends string = string> {
  id: TSort
  name: string
  size: number
  /** width on tablets */
  compactSize?: number
  align?: 'right' | 'center'
  isMuted?: boolean
  isHiddenByDefault?: boolean
  /** the first click sorts from big to small: amounts and dates */
  isDescFirst?: boolean
}

export const COLUMN_WIDTH = { min: 72, max: 700, step: 16 }

/** Stretches columns to the available width, keeping their proportions. */
export function fitWidths(
  columns: { id: string; width: number }[],
  available: number,
): Record<string, number> {
  const sum = columns.reduce((total, column) => total + column.width, 0)
  const scale = Math.max(1, available / sum)
  return Object.fromEntries(columns.map(({ id, width }) => [id, Math.floor(width * scale)]))
}

/** Stored settings survive only while they describe the current set of columns. */
export function restoreOrder(stored: unknown, ids: string[]): string[] {
  const isValid =
    Array.isArray(stored) && stored.length === ids.length && ids.every((id) => stored.includes(id))
  return isValid ? (stored as string[]) : ids
}
