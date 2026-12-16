import { expect, it } from 'vitest'

import { cancelled, dropped, movedOver, pickedUp } from './announcements'

it('F-11: says each step of a move in the words of spec 5.7 (PIPE-6)', () => {
  const name = 'Website redesign'
  expect(pickedUp(name, { stage: 'proposal', index: 1 }, 5)).toBe(
    'Picked up Website redesign, in Proposal, position 2 of 5.',
  )
  expect(movedOver(name, { stage: 'negotiation', index: 0 }, 3)).toBe(
    'Website redesign is over Negotiation, position 1 of 3.',
  )
  expect(dropped(name, { stage: 'negotiation', index: 0 }, 3)).toBe(
    'Dropped Website redesign in Negotiation, position 1 of 3.',
  )
  expect(cancelled(name, 'proposal')).toBe('Move cancelled. Website redesign is back in Proposal.')
})
