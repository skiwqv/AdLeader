/** Calendar dates travel as `YYYY-MM-DD` strings: they compare and sort as text and have no time zone. */
const DAY_MS = 86_400_000

const toMs = (date: string) => Date.parse(`${date}T00:00:00Z`)
const toIso = (ms: number) => new Date(ms).toISOString().slice(0, 10)

export const addDays = (date: string, days: number) => toIso(toMs(date) + days * DAY_MS)
export const diffDays = (from: string, to: string) => Math.round((toMs(to) - toMs(from)) / DAY_MS)
export const weekday = (date: string) => new Date(toMs(date)).getUTCDay()

export function eachDay(from: string, to: string): string[] {
  return Array.from({ length: Math.max(0, diffDays(from, to) + 1) }, (_, i) => addDays(from, i))
}

export function today(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
