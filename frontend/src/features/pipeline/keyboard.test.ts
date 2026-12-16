import { describe, expect, it } from 'vitest'

import { placeAfterKey } from './keyboard'

describe('F-21: where a key takes a card (PIPE-6)', () => {
  /** The cards in each column, apart from the one moving. */
  const others = { new: 3, qualified: 0, proposal: 1, negotiation: 4, won: 2, lost: 0 }
  const after = (code: string, stage: keyof typeof others, index: number) => {
    const place = placeAfterKey(code, { stage, index }, others)
    return [place.stage, place.index]
  }

  it('goes one place up or down, and stops at the ends', () => {
    expect(after('ArrowDown', 'new', 1)).toEqual(['new', 2])
    expect(after('ArrowDown', 'new', 3)).toEqual(['new', 3])
    expect(after('ArrowUp', 'new', 1)).toEqual(['new', 0])
    expect(after('ArrowUp', 'new', 0)).toEqual(['new', 0])
  })

  it('goes to the next column at the same place, or last in a shorter one', () => {
    expect(after('ArrowRight', 'proposal', 1)).toEqual(['negotiation', 1])
    expect(after('ArrowLeft', 'negotiation', 4)).toEqual(['proposal', 1])
  })

  it('never skips an empty column', () => {
    expect(after('ArrowRight', 'new', 2)).toEqual(['qualified', 0])
    expect(after('ArrowLeft', 'proposal', 1)).toEqual(['qualified', 0])
  })

  it('stops at the first and last columns, and ignores other keys', () => {
    expect(after('ArrowLeft', 'new', 2)).toEqual(['new', 2])
    expect(after('ArrowRight', 'lost', 0)).toEqual(['lost', 0])
    expect(after('KeyA', 'won', 1)).toEqual(['won', 1])
  })
})
