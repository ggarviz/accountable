import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import type { Deal, Stage } from '@/features/deals/deal'
import { applyMove, columnsOf, openTotals, placeDeal, placeOf, shareOf, showAt, totalsOf } from './board'

let lastId = 0

function deal(name: string, stage: Stage, position: number, fields: Partial<Deal> = {}): Deal {
  lastId += 1
  return {
    id: lastId,
    name,
    organization_id: null,
    organization_name: null,
    main_contact_id: null,
    main_contact_name: null,
    main_contact_is_customer: null,
    stage,
    value_cents: 100_000,
    probability: 10,
    expected_cents: 10_000,
    close_date: '2027-02-01',
    late: false,
    days_late: 0,
    position,
    furthest_stage: 'new',
    created_at: '2026-10-12T17:00:00Z',
    updated_at: '2026-10-12T17:00:00Z',
    ...fields,
  }
}

const namesIn = (deals: Deal[], stage: Stage) => columnsOf(deals)[stage].map(({ name }) => name)
const find = (deals: Deal[], name: string) => deals.find((each) => each.name === name)!
const positions = (deals: Deal[], stage: Stage) => columnsOf(deals)[stage].map(({ position }) => position)

describe('F-9: a move on the board, before the server replies (RULE-1, RULE-4, RULE-8)', () => {
  // The board of backend/tests/crm/test_move.py, whose cases these follow.
  let board: Deal[]

  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2026, 11, 15, 10) })
    board = [
      ...['A', 'B', 'C', 'D'].map((name, position) => deal(name, 'new', position)),
      ...['P', 'Q'].map((name, position) => deal(name, 'proposal', position)),
    ]
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  const move = (name: string, stage: Stage, index: number, close_date?: string) =>
    applyMove(board, find(board, name).id, { stage, index, close_date })

  it('puts the deal at its place in its own column (B-13)', () => {
    board = move('A', 'new', 2)
    expect(namesIn(board, 'new')).toEqual(['B', 'C', 'A', 'D'])
    board = move('D', 'new', 0)
    expect(namesIn(board, 'new')).toEqual(['D', 'B', 'C', 'A'])
    expect(positions(board, 'new')).toEqual([0, 1, 2, 3])
  })

  it('puts the deal in another column, with its usual probability (B-14)', () => {
    board = move('B', 'proposal', 1)
    expect(namesIn(board, 'new')).toEqual(['A', 'C', 'D'])
    expect(namesIn(board, 'proposal')).toEqual(['P', 'B', 'Q'])
    expect(positions(board, 'new')).toEqual([0, 1, 2])
    expect(positions(board, 'proposal')).toEqual([0, 1, 2])
    expect(find(board, 'B')).toMatchObject({
      stage: 'proposal',
      probability: 50,
      expected_cents: 50_000,
      close_date: '2027-02-01',
    })
  })

  it('closes a deal today, and no longer late', () => {
    board = [...board, deal('Late', 'new', 4, { late: true, days_late: 5, close_date: '2026-12-10' })]
    expect(find(move('Late', 'qualified', 0), 'Late')).toMatchObject({ late: true, days_late: 5 })
    const closed = { close_date: '2026-12-15', late: false, days_late: 0 }
    expect(find(move('Late', 'won', 0), 'Late')).toMatchObject({ ...closed, probability: 100, expected_cents: 100_000 })
    expect(find(move('Late', 'lost', 0), 'Late')).toMatchObject({ ...closed, probability: 0, expected_cents: 0 })
  })

  it('puts a deal last when its place is past the end (B-15)', () => {
    expect(namesIn(move('A', 'proposal', 99), 'proposal')).toEqual(['P', 'Q', 'A'])
    expect(namesIn(move('B', 'new', 99), 'new')).toEqual(['A', 'C', 'D', 'B'])
  })

  it('changes nothing when the deal stays in its place (B-15)', () => {
    expect(move('C', 'new', 2)).toEqual(board)
  })

  it('reopens a deal with the close date given, or 30 days from today (B-16)', () => {
    board = [...board, deal('Won', 'won', 0, { close_date: '2026-11-25', probability: 100 })]
    expect(find(move('Won', 'negotiation', 0, '2027-01-05'), 'Won')).toMatchObject({
      close_date: '2027-01-05',
      probability: 75,
    })
    expect(find(move('Won', 'negotiation', 0), 'Won').close_date).toBe('2027-01-14')
  })

  it('puts a deal back where it was when a move fails', () => {
    const before = find(board, 'B')
    expect(placeDeal(move('B', 'won', 0), before, placeOf(before))).toEqual(board)
  })

  it('shows a deal where it would land while it moves, and changes nothing else', () => {
    const columns = columnsOf(board)
    const names = (stage: Stage, index: number) =>
      showAt(columns, find(board, 'B'), { stage, index })[stage].map(({ name }) => name)
    expect(names('new', 0)).toEqual(['B', 'A', 'C', 'D'])
    expect(names('new', 3)).toEqual(['A', 'C', 'D', 'B'])
    expect(names('proposal', 1)).toEqual(['P', 'B', 'Q'])

    const shown = showAt(columns, find(board, 'B'), { stage: 'proposal', index: 1 })
    expect(shown.new.map(({ name }) => name)).toEqual(['A', 'C', 'D'])
    expect(shown.proposal[1]).toBe(find(board, 'B'))
    expect(shown.won).toBe(columns.won)
  })

  it('leaves the deals alone when the deal is gone', () => {
    expect(applyMove(board, 999_999, { stage: 'won', index: 0 })).toBe(board)
  })
})

describe('F-10: the totals after a move (PIPE-3)', () => {
  const priced = (name: string, stage: Stage, position: number, value_cents: number, probability: number) =>
    deal(name, stage, position, { value_cents, probability, expected_cents: (value_cents * probability) / 100 })
  const board = [
    priced('Small', 'new', 0, 100_000, 10),
    priced('Large', 'proposal', 0, 300_000, 50),
    priced('Won', 'won', 0, 500_000, 100),
  ]
  const won = applyMove(board, board[1].id, { stage: 'won', index: 0 })
  const moved = applyMove(board, board[0].id, { stage: 'negotiation', index: 0 })

  it('counts only the open deals in the header', () => {
    expect(openTotals(board)).toEqual({ count: 2, value: 400_000, expected: 160_000 })
    expect(openTotals(won)).toEqual({ count: 1, value: 100_000, expected: 10_000 })
    expect(openTotals(moved)).toEqual({ count: 2, value: 400_000, expected: 225_000 })
  })

  it("adds up each column's deals", () => {
    expect(totalsOf(columnsOf(won).won)).toEqual({ count: 2, value: 800_000, expected: 800_000 })
    expect(totalsOf(columnsOf(won).proposal)).toEqual({ count: 0, value: 0, expected: 0 })
  })

  it("gives each stage's share of the open value", () => {
    expect(shareOf(100_000, 400_000)).toBe(25)
    expect(shareOf(100_000, 300_000)).toBe(33)
    expect(shareOf(0, 0)).toBe(0)
  })

  it('rounds expected revenue half up, as the backend does', () => {
    const odd = applyMove([deal('Odd', 'new', 0, { value_cents: 3 })], lastId, { stage: 'proposal', index: 0 })
    expect(odd[0].expected_cents).toBe(2)
  })
})
