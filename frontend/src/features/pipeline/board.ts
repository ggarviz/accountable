/** Where the board's deals are, what a move does to them, and the totals over them. */

import { closeDateAfterStage, isOpen, stageInfo, STAGES, type Deal, type Move, type Stage } from '@/features/deals/deal'

/** A place on the board: a column, and a place in it, 0 at the top. */
export type Place = { stage: Stage; index: number }

export function placeOf(deal: Deal): Place {
  return { stage: deal.stage, index: deal.position }
}

export function samePlace(a: Place, b: Place): boolean {
  return a.stage === b.stage && a.index === b.index
}

/** The deals of each column, top first (PIPE-1). */
export function columnsOf(deals: Deal[]): Record<Stage, Deal[]> {
  const inColumn = (stage: Stage) =>
    deals.filter((deal) => deal.stage === stage).toSorted((a, b) => a.position - b.position)
  return Object.fromEntries(STAGES.map(({ id }) => [id, inColumn(id)])) as Record<Stage, Deal[]>
}

/**
 * The columns with this deal shown at a place, while it's being moved. Nothing else about it changes yet.
 * The other deals and columns are the same objects, so that only the two columns involved are drawn again.
 */
export function showAt(columns: Record<Stage, Deal[]>, deal: Deal, { stage, index }: Place): Record<Stage, Deal[]> {
  const without = columns[deal.stage].filter(({ id }) => id !== deal.id)
  const taken = { ...columns, [deal.stage]: without }
  return { ...taken, [stage]: taken[stage].toSpliced(index, 0, deal) }
}

/** The deals with this one put at a place, and the columns numbered again. A place past the end is the last one. */
export function placeDeal(deals: Deal[], deal: Deal, { stage, index }: Place): Deal[] {
  const columns = columnsOf(deals.filter(({ id }) => id !== deal.id))
  columns[stage].splice(index, 0, { ...deal, stage })
  return Object.values(columns)
    .flatMap((column) => column.map((each, position) => (each.position === position ? each : { ...each, position })))
    .toSorted((a, b) => a.id - b.id) // The server's order.
}

/**
 * The deals after a move, shown until the server replies (PIPE-3).
 *
 * It follows the same rules as the backend's `move_deal`, in deal_rules.py, for what the board shows:
 * the place, the probability and the close date (RULE-1, RULE-4, RULE-8). The reply brings the rest.
 */
export function applyMove(deals: Deal[], id: number, { stage, index, close_date }: Move): Deal[] {
  const deal = deals.find((each) => each.id === id)
  if (!deal) return deals
  if (stage === deal.stage) return placeDeal(deals, deal, { stage, index })

  const { open, probability } = stageInfo(stage)
  const reopens = open && !isOpen(deal.stage)
  const moved: Deal = {
    ...deal,
    probability,
    expected_cents: expectedCents(deal.value_cents, probability),
    close_date: (reopens && close_date) || closeDateAfterStage(deal.stage, stage, deal.close_date),
    late: open && deal.late,
    days_late: open ? deal.days_late : 0,
  }
  return placeDeal(deals, moved, { stage, index })
}

/** Value times probability, rounded half up to the cent, as the backend does it (RULE-6). */
export function expectedCents(valueCents: number, probability: number): number {
  return Math.floor((valueCents * probability + 50) / 100)
}

export type Totals = { count: number; value: number; expected: number }

export function totalsOf(deals: Deal[]): Totals {
  return {
    count: deals.length,
    value: deals.reduce((sum, deal) => sum + deal.value_cents, 0),
    expected: deals.reduce((sum, deal) => sum + deal.expected_cents, 0),
  }
}

/** The totals in the board's header, over the deals still open (PIPE-3). */
export function openTotals(deals: Deal[]): Totals {
  return totalsOf(deals.filter(({ stage }) => isOpen(stage)))
}

/** A column's share of the open value, in whole percent. */
export function shareOf(value: number, openValue: number): number {
  return openValue === 0 ? 0 : Math.round((value / openValue) * 100)
}
