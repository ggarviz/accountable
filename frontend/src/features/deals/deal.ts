import { daysFromToday, formatCount } from '@/lib/format'

export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'

type StageInfo = {
  id: Stage
  label: string
  open: boolean
  /** The usual probability of close, in percent (RULE-1). The backend has the same table. */
  probability: number
  /** The stage's color, for dots and charts. */
  color: string
  /** Behind its badges and its pipeline column. */
  tint: string
  /** Behind text, in solid blocks, and the color of that text (5.2). */
  fill: string
  onFill: string
  /**
   * Behind a count on the solid block: lighter or darker than its color, whichever keeps the count above
   * AA. Most of these colors have no contrast to spare.
   */
  inset: string
}

const MIDNIGHT = '#073B4C'
const WHITE = '#FFFFFF'

/** The stages in order, with their colors (Decision 3). */
export const STAGES: StageInfo[] = [
  { id: 'new', label: 'New', open: true, probability: 10, color: '#9FD2E3', tint: '#E5F2F7', fill: '#9FD2E3', onFill: MIDNIGHT, inset: 'bg-white/35' },
  { id: 'qualified', label: 'Qualified', open: true, probability: 25, color: '#4FA9C8', tint: '#E5F2F7', fill: '#4FA9C8', onFill: MIDNIGHT, inset: 'bg-white/35' },
  { id: 'proposal', label: 'Proposal', open: true, probability: 50, color: '#127FA5', tint: '#E5F2F7', fill: '#127FA5', onFill: WHITE, inset: 'bg-ink/25' },
  { id: 'negotiation', label: 'Negotiation', open: true, probability: 75, color: '#0A4D66', tint: '#E5F2F7', fill: '#0A4D66', onFill: WHITE, inset: 'bg-white/20' },
  { id: 'won', label: 'Won', open: false, probability: 100, color: '#06D6A0', tint: '#E6FBF5', fill: '#06D6A0', onFill: MIDNIGHT, inset: 'bg-white/35' },
  // Raspberry is too light behind white text, so the solid block uses its ink.
  { id: 'lost', label: 'Lost', open: false, probability: 0, color: '#EF476F', tint: '#FDE9EE', fill: '#D91342', onFill: WHITE, inset: 'bg-ink/25' },
]

export function stageInfo(stage: Stage): StageInfo {
  return STAGES.find(({ id }) => id === stage)!
}

export function isOpen(stage: Stage): boolean {
  return stageInfo(stage).open
}

export type Deal = {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  main_contact_id: number | null
  main_contact_name: string | null
  main_contact_is_customer: boolean | null
  stage: Stage
  value_cents: number
  probability: number
  expected_cents: number
  close_date: string
  /** Open, with its close date in the past (DEAL-4). The backend works it out. */
  late: boolean
  days_late: number
  /** Its place in its pipeline column, 0 at the top. */
  position: number
  furthest_stage: Stage
  created_at: string
  updated_at: string
}

/** The fields a form saves. */
export type DealFields = Pick<
  Deal,
  'name' | 'organization_id' | 'main_contact_id' | 'stage' | 'value_cents' | 'probability' | 'close_date'
>

/** Where to put a deal on the board: its stage, and its place in that column, 0 at the top (PIPE-2). */
export type Move = {
  stage: Stage
  index: number
  /** The new expected close date, when a Won or Lost deal reopens (DEAL-7). */
  close_date?: string
}

/** The main contact who became a customer with a move or a save, if any (RULE-5). */
type PromotedContact = { id: number; name: string } | null

export type MoveReply = { deal: Deal; promoted_contact: PromotedContact }

/** The reply to creating or editing a deal. */
export type SavedDeal = Deal & { promoted_contact: PromotedContact }

function withNewCustomer(message: string, contact: PromotedContact): string {
  return contact ? `${message} ${contact.name} is now a customer.` : message
}

/** The message after a move: "Website redesign won. Maria Chen is now a customer." (FMT-4) */
export function describeMove({ deal, promoted_contact }: MoveReply): string {
  const moved = deal.stage === 'won' ? `${deal.name} won.` : `${deal.name} moved to ${stageInfo(deal.stage).label}.`
  return withNewCustomer(moved, promoted_contact)
}

/** The message after the deal form saves: "Deal saved. Maria Chen is now a customer." (FMT-4) */
export function describeSave({ promoted_contact }: SavedDeal): string {
  return withNewCustomer('Deal saved.', promoted_contact)
}

/** The message when a move can't be saved (PIPE-7). */
export const MOVE_FAILED = "Couldn't move the deal. Try again."

/** Whether a move asks first: it closes the deal (DEAL-8), or reopens it and needs a close date (DEAL-7). */
export function asksFirst(from: Stage, to: Stage): boolean {
  return from !== to && !(isOpen(from) && isOpen(to))
}

/** What moving a deal to Won or Lost does, under "Move Website redesign to Won?" (DEAL-8). */
export function describeClosing(
  deal: Pick<Deal, 'main_contact_name' | 'main_contact_is_customer'>,
  stage: Stage,
): string {
  const newCustomer = stage === 'won' && !deal.main_contact_is_customer && deal.main_contact_name
  return newCustomer
    ? `Its close date will be today, and ${newCustomer} will become a customer.`
    : 'Its close date will be today.'
}

/** The order of the deals on another record's page: open ones first, by close date, then the latest closed. */
export function compareLinkedDeals(a: Deal, b: Deal): number {
  if (isOpen(a.stage) !== isOpen(b.stage)) return isOpen(a.stage) ? -1 : 1
  const byDate = a.close_date.localeCompare(b.close_date)
  return isOpen(a.stage) ? byDate : -byDate
}

/** A new or reopened deal is expected to close this many days from today (DEAL-1, DEAL-7). */
export const EXPECTED_CLOSE_DAYS = 30

/**
 * The close date a deal's form shows after its stage changes from one to another, so that it shows
 * what will be saved (RULE-4, DEAL-7): today for Won and Lost, and 30 days from today when the deal
 * reopens. `original` is the saved deal: going back to its stage brings back its date.
 */
export function closeDateAfterStage(
  from: Stage,
  to: Stage,
  current: string,
  original?: Pick<Deal, 'stage' | 'close_date'>,
): string {
  if (isOpen(from) && isOpen(to)) return current
  if (original?.stage === to) return original.close_date
  if (!isOpen(to)) return daysFromToday(0)
  return original && isOpen(original.stage) ? original.close_date : daysFromToday(EXPECTED_CLOSE_DAYS)
}

export type DealDeleteImpact = { activity_count: number; stage_change_count: number }

/** What deleting a deal does, under "Delete Website redesign?" (DEL-1). */
export function describeDealDelete({ activity_count, stage_change_count }: DealDeleteImpact): string {
  const going = [
    activity_count > 0 && formatCount(activity_count, 'activity', 'activities'),
    stage_change_count > 0 && `${activity_count > 0 ? 'its ' : ''}stage history`,
  ].filter(Boolean)
  const gone = going.length > 0 ? `Its ${going.join(' and ')} will be deleted. ` : ''
  return `${gone}This can't be undone.`
}
