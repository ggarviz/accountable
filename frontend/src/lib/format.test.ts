/** F-1 to F-4. These run in America/Los_Angeles, a time zone behind UTC. */

import { afterEach, beforeEach, describe, expect, it, test, vi } from 'vitest'

import {
  dateTimeToEdit,
  daysFromToday,
  formatCount,
  formatDate,
  formatDateTime,
  formatDaysAway,
  formatMoney,
  formatMonth,
  formatPercent,
  formatShortMoney,
  formatShortMonth,
  moneyToEdit,
  parseDateTime,
  parseMoney,
} from './format'

describe('F-1: amounts and percentages (FMT-2)', () => {
  test.each([
    [123456, '$1,234.56'],
    [0, '$0.00'],
    [12000000, '$120,000.00'],
  ])('%i cents is %s', (cents, text) => {
    expect(formatMoney(cents)).toBe(text)
  })

  test.each([
    [0, '$0'],
    [4000000, '$40K'],
    [12000000, '$120K'],
    [120000000, '$1.2M'],
  ])('%i cents is %s on an axis', (cents, text) => {
    expect(formatShortMoney(cents)).toBe(text)
  })

  it('shows a probability as 50%', () => {
    expect(formatPercent(50)).toBe('50%')
  })

  it('counts with the right word', () => {
    expect(formatCount(1, 'deal', 'deals')).toBe('1 deal')
    expect(formatCount(0, 'deal', 'deals')).toBe('0 deals')
    expect(formatCount(1230, 'deal', 'deals')).toBe('1,230 deals')
  })
})

describe('F-2: dates and times (FMT-1, FMT-3)', () => {
  it('runs in a time zone behind UTC', () => {
    expect(new Date('2026-12-15').getDate()).toBe(14)
  })

  it('keeps the day of a date with no time', () => {
    expect(formatDate('2026-12-15')).toBe('Dec 15, 2026')
  })

  it('gives a date and time box local time, and reads it back into UTC', () => {
    expect(dateTimeToEdit('2026-12-15T22:30:45Z')).toBe('2026-12-15T14:30')
    expect(parseDateTime('2026-12-15T14:30')).toBe('2026-12-15T22:30:00.000Z')
    // In summer the same time zone is an hour closer to UTC.
    expect(parseDateTime('2026-07-01T14:30')).toBe('2026-07-01T21:30:00.000Z')
  })

  it('shows a time in UTC as local time', () => {
    expect(formatDateTime('2026-12-15T22:30:00Z')).toBe('Dec 15, 2026, 2:30 PM')
    expect(formatDateTime('2026-12-15T05:00:00Z')).toBe('Dec 14, 2026, 9:00 PM')
  })

  describe('late in the evening, when UTC is already on the next day', () => {
    beforeEach(() => {
      vi.useFakeTimers({ now: new Date('2026-12-16T06:30:00Z') })
    })
    afterEach(() => {
      vi.useRealTimers()
    })

    it("counts days from the computer's own date", () => {
      expect(daysFromToday(0)).toBe('2026-12-15')
      expect(daysFromToday(30)).toBe('2027-01-14')
    })
  })
})

describe('F-3: days away and months (FMT-1, DASH-7)', () => {
  test.each([
    [0, 'Today'],
    [1, 'In 1 day'],
    [3, 'In 3 days'],
    [-1, '1 day overdue'],
    [-5, '5 days overdue'],
  ])('%i days away is "%s"', (days, text) => {
    expect(formatDaysAway(days)).toBe(text)
  })

  it('shows months as Mar 2026, or Mar on an axis', () => {
    expect(formatMonth('2026-03')).toBe('Mar 2026')
    expect(formatShortMonth('2026-03')).toBe('Mar')
  })
})

describe('F-4: typed amounts (FMT-5)', () => {
  test.each([
    ['1234.56', 123456],
    ['1,234.56', 123456],
    ['1234', 123400],
    ['$1,234.5', 123450],
    [' 0 ', 0],
    // 4.35 * 100 is 434.99999999999994 in floating point.
    ['4.35', 435],
  ])('reads "%s"', (text, cents) => {
    expect(parseMoney(text)).toBe(cents)
  })

  test.each(['abc', '-5', '1.234', '', '12,34', '1e5', '99999999999999999'])('refuses "%s"', (text) => {
    expect(parseMoney(text)).toBeNull()
  })

  it('shows cents as an amount to edit, which reads back the same', () => {
    expect(moneyToEdit(3600050)).toBe('36,000.50')
    expect(parseMoney(moneyToEdit(3600050))).toBe(3600050)
  })
})
