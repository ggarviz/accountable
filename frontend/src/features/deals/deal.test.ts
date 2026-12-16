import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest'

import {
  asksFirst,
  closeDateAfterStage,
  compareLinkedDeals,
  describeClosing,
  describeDealDelete,
  describeMove,
  describeSave,
  STAGES,
  type Deal,
  type SavedDeal,
  type Stage,
} from './deal'

/** The WCAG contrast between two colors, from 1 to 21. */
function contrast(a: string, b: string): number {
  const luminance = (hex: string) => {
    const [red, green, blue] = [1, 3, 5]
      .map((start) => Number.parseInt(hex.slice(start, start + 2), 16) / 255)
      .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue
  }
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x)
  return (light + 0.05) / (dark + 0.05)
}

describe('F-6: the stages (RULE-1, A11Y-1)', () => {
  it('has them in order, with their usual probabilities', () => {
    expect(STAGES.map(({ id, probability }) => [id, probability])).toEqual([
      ['new', 10],
      ['qualified', 25],
      ['proposal', 50],
      ['negotiation', 75],
      ['won', 100],
      ['lost', 0],
    ])
  })

  it('puts Midnight or white on each solid stage color, as spec 5.2 says', () => {
    const [midnight, white] = ['#073B4C', '#FFFFFF']
    expect(STAGES.map(({ onFill }) => onFill)).toEqual([midnight, midnight, white, white, midnight, white])
  })

  test.each(STAGES)('$label meets AA contrast on its solid color and its tint', ({ fill, onFill, tint }) => {
    expect(contrast(fill, onFill)).toBeGreaterThanOrEqual(4.5)
    expect(contrast(tint, '#073B4C')).toBeGreaterThanOrEqual(4.5)
  })
})

describe('F-7: the text for deleting a deal (DEL-1)', () => {
  test.each([
    [6, 2, "Its 6 activities and its stage history will be deleted. This can't be undone."],
    [1, 1, "Its 1 activity and its stage history will be deleted. This can't be undone."],
    [3, 0, "Its 3 activities will be deleted. This can't be undone."],
    [0, 2, "Its stage history will be deleted. This can't be undone."],
    [0, 0, "This can't be undone."],
  ])('with %i activities and %i stage changes', (activity_count, stage_change_count, text) => {
    expect(describeDealDelete({ activity_count, stage_change_count })).toBe(text)
  })
})

describe('F-15: the close date after a change of stage in the form (RULE-4, DEAL-7)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 15, 10) })
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('stays as it is between open stages', () => {
    expect(closeDateAfterStage('new', 'proposal', '2027-03-01')).toBe('2027-03-01')
  })

  it('becomes today on Won or Lost', () => {
    expect(closeDateAfterStage('new', 'won', '2027-03-01')).toBe('2026-12-15')
    const won = { stage: 'won', close_date: '2026-11-03' } as const
    expect(closeDateAfterStage('won', 'lost', won.close_date, won)).toBe('2026-12-15')
  })

  it('becomes 30 days from today when a closed deal reopens', () => {
    const won = { stage: 'won', close_date: '2026-11-03' } as const
    expect(closeDateAfterStage('won', 'proposal', won.close_date, won)).toBe('2027-01-14')
  })

  it("comes back when the form goes back to the deal's own stage", () => {
    const won = { stage: 'won', close_date: '2026-11-03' } as const
    expect(closeDateAfterStage('proposal', 'won', '2027-01-14', won)).toBe('2026-11-03')
    const open = { stage: 'proposal', close_date: '2026-12-22' } as const
    expect(closeDateAfterStage('won', 'negotiation', '2026-12-15', open)).toBe('2026-12-22')
  })
})

describe("F-19: deals on another record's page, and moving one (ORG-3, CON-4, DEAL-8, FMT-4)", () => {
  const deal = (name: string, stage: Stage, close_date = '2026-12-22') => ({ name, stage, close_date }) as Deal

  it('lists open deals first, by close date, then the latest closed', () => {
    const deals = [
      deal('Won in March', 'won', '2026-03-10'),
      deal('Due in January', 'new', '2027-01-20'),
      deal('Lost in June', 'lost', '2026-06-02'),
      deal('Late', 'negotiation', '2026-12-01'),
    ]
    expect(deals.toSorted(compareLinkedDeals).map(({ name }) => name)).toEqual([
      'Late',
      'Due in January',
      'Lost in June',
      'Won in March',
    ])
  })

  it('says what a move did, and who became a customer', () => {
    const maria = { id: 1, name: 'Maria Chen' }
    const move = (stage: Stage, promoted_contact: typeof maria | null = null) =>
      describeMove({ deal: deal('Website redesign', stage), promoted_contact })
    expect(move('won', maria)).toBe('Website redesign won. Maria Chen is now a customer.')
    expect(move('won')).toBe('Website redesign won.')
    expect(move('lost')).toBe('Website redesign moved to Lost.')
    expect(move('proposal')).toBe('Website redesign moved to Proposal.')
  })

  it('says who became a customer when the form saved a won deal', () => {
    const saved = (promoted_contact: SavedDeal['promoted_contact']) =>
      describeSave({ ...deal('Website redesign', 'won'), promoted_contact })
    expect(saved({ id: 1, name: 'Maria Chen' })).toBe('Deal saved. Maria Chen is now a customer.')
    expect(saved(null)).toBe('Deal saved.')
  })

  it('asks before a move that closes or reopens a deal', () => {
    expect(asksFirst('proposal', 'won')).toBe(true)
    expect(asksFirst('won', 'lost')).toBe(true)
    expect(asksFirst('lost', 'new')).toBe(true)
    expect(asksFirst('new', 'negotiation')).toBe(false)
    expect(asksFirst('won', 'won')).toBe(false)
  })

  it('says what moving to Won or Lost will do', () => {
    const marias = { main_contact_name: 'Maria Chen', main_contact_is_customer: false }
    const closesToday = 'Its close date will be today.'
    expect(describeClosing(marias, 'won')).toBe('Its close date will be today, and Maria Chen will become a customer.')
    expect(describeClosing(marias, 'lost')).toBe(closesToday)
    expect(describeClosing({ ...marias, main_contact_is_customer: true }, 'won')).toBe(closesToday)
    expect(describeClosing({ main_contact_name: null, main_contact_is_customer: null }, 'won')).toBe(closesToday)
  })
})
