/**
 * Moving a card with the arrow keys (PIPE-6).
 *
 * It goes by column and place. dnd-kit's own way goes by position on the screen, which can skip an
 * empty column, or land in the wrong place when a column is scrolled.
 */

import { STAGES, type Stage } from '@/features/deals/deal'
import type { Place } from './board'

/** The place after a key: the next column with ← and →, or the next place in the column with ↑ and ↓. */
export function placeAfterKey(code: string, place: Place, others: Record<Stage, number>): Place {
  const { stage, index } = place
  if (code === 'ArrowUp') return { stage, index: Math.max(index - 1, 0) }
  if (code === 'ArrowDown') return { stage, index: Math.min(index + 1, others[stage]) }

  const step = { ArrowLeft: -1, ArrowRight: 1 }[code]
  const next = step && STAGES[STAGES.findIndex(({ id }) => id === stage) + step]
  // At the same height, or last in a shorter column.
  return next ? { stage: next.id, index: Math.min(index, others[next.id]) } : place
}
