import type { Campaign } from './campaigns'
import { diffDays } from './dates'

export type PaceIssue = 'over' | 'fast' | null

/** Spending this far ahead of the calendar counts as a warning. */
export const FAST_MARGIN = 0.08

export interface Pace {
  /** share of the budget already spent, may exceed 1 */
  spent: number
  /** share of the run already passed, 0–1 */
  time: number
  issue: PaceIssue
}

type Pacing = Pick<Campaign, 'budget' | 'spent' | 'startDate' | 'endDate' | 'status'>

export function pace(campaign: Pacing, today: string): Pace {
  const spent = campaign.spent / campaign.budget
  const passed =
    diffDays(campaign.startDate, today) / diffDays(campaign.startDate, campaign.endDate)
  const time = Math.min(1, Math.max(0, passed))
  const isFast = campaign.status === 'active' && spent > time + FAST_MARGIN
  return { spent, time, issue: spent > 1 ? 'over' : isFast ? 'fast' : null }
}
