import { describe, expect, it } from 'vitest'

import { chooseRange, describeRange, problemWith, readRange, shortRange, writeRange, type Range } from './range'

const TODAY = new Date(2026, 11, 15)
const read = (address: string, today = TODAY) => readRange(new URLSearchParams(address), today)

describe('F-8: the date range', () => {
  it('has the months of each choice', () => {
    const year = { from: '2026-01', to: '2026-12' }
    expect(read('')).toEqual({ choice: 'last-12-months', ...year })
    expect(read('range=this-year')).toEqual({ choice: 'this-year', ...year })
    expect(read('range=last-year')).toEqual({ choice: 'last-year', from: '2025-01', to: '2025-12' })
    expect(read('from=2026-03&to=2026-08')).toEqual({ choice: 'custom', from: '2026-03', to: '2026-08' })
  })

  it('counts 12 months back from any day', () => {
    expect(read('', new Date(2027, 2, 31))).toMatchObject({ from: '2026-04', to: '2027-03' })
    expect(read('range=this-year', new Date(2027, 0, 1))).toMatchObject({ from: '2027-01', to: '2027-12' })
  })

  it('refuses a custom range that starts after it ends, or has no month', () => {
    expect(problemWith({ from: '2026-08', to: '2026-03' })).toMatchObject({ typing: false })
    expect(problemWith({ from: '', to: '2026-03' })).toMatchObject({ typing: true })
    expect(problemWith({ from: '0202-01', to: '2026-03' })).toMatchObject({ typing: true })
    expect(problemWith({ from: '2026-03', to: '2026-03' })).toBeUndefined()
    for (const address of ['from=2026-08&to=2026-03', 'from=2026-13&to=2027-01', 'from=2026-03', 'range=other']) {
      expect(read(address).choice).toBe('last-12-months')
    }
  })

  it('reads back from the address as it was written', () => {
    const shown = { from: '2026-02', to: '2026-05' }
    const ranges: Range[] = (['last-12-months', 'this-year', 'last-year', 'custom'] as const).map((choice) =>
      chooseRange(choice, shown, TODAY),
    )
    for (const range of ranges) expect(readRange(writeRange(range), TODAY)).toEqual(range)
    expect(ranges[3]).toEqual({ choice: 'custom', ...shown })
    expect(String(writeRange(ranges[0]))).toBe('')
  })

  it('says the range in words', () => {
    expect(describeRange({ from: '2026-01', to: '2026-12' })).toBe('from January to December 2026')
    expect(describeRange({ from: '2025-04', to: '2026-03' })).toBe('from April 2025 to March 2026')
    expect(describeRange({ from: '2026-12', to: '2026-12' })).toBe('in December 2026')
    expect(shortRange({ from: '2025-04', to: '2026-03' })).toBe('Apr 2025 – Mar 2026')
  })
})
