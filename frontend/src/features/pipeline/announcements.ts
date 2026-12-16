/** What a screen reader hears while a card moves, in the words of spec 5.7 (PIPE-6). */

import { stageInfo, type Stage } from '@/features/deals/deal'
import type { Place } from './board'

/** Read with every card. */
export const INSTRUCTIONS =
  'Press Enter to open the deal. To move it, press Space, then the arrow keys. Press Space again to drop it, or Escape to cancel.'

/** "Proposal, position 2 of 5". `count` is the number of cards in the column, this one included. */
function spot({ stage, index }: Place, count: number): string {
  return `${stageInfo(stage).label}, position ${index + 1} of ${count}`
}

export function pickedUp(name: string, place: Place, count: number): string {
  return `Picked up ${name}, in ${spot(place, count)}.`
}

export function movedOver(name: string, place: Place, count: number): string {
  return `${name} is over ${spot(place, count)}.`
}

export function dropped(name: string, place: Place, count: number): string {
  return `Dropped ${name} in ${spot(place, count)}.`
}

export function cancelled(name: string, stage: Stage): string {
  return `Move cancelled. ${name} is back in ${stageInfo(stage).label}.`
}
