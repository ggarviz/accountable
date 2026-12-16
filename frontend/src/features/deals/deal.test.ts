import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest'

import { closeDateAfterStage, describeDealDelete, STAGES } from './deal'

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
