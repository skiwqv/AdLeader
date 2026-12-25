import type { Transaction } from './transactions'

type Cell = string | number

/** Text that starts like a formula gets an apostrophe, or Excel would run it. */
const cell = (value: Cell) => {
  const text = typeof value === 'string' && /^[=+\-@\t\r]/.test(value) ? `'${value}` : String(value)
  return `"${text.replace(/"/g, '""')}"`
}

/** The BOM makes Excel read the file as UTF-8. */
export const toCsv = (rows: readonly (readonly Cell[])[]) =>
  `\uFEFF${rows.map((row) => row.map(cell).join(',')).join('\r\n')}`

const HEADER = ['Number', 'Date', 'Client', 'Campaign', 'Channel', 'Type', 'Amount, USD', 'Note']

export const transactionsToCsv = (rows: readonly Transaction[]) =>
  toCsv([
    HEADER,
    ...rows.map((t) => [
      t.id,
      t.date,
      t.clientName,
      t.campaignName,
      t.channel,
      t.type,
      t.amount,
      t.note,
    ]),
  ])
