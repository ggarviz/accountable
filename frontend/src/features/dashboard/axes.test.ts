import { describe, expect, it, test } from 'vitest'

import { formatShortMoney } from '@/lib/format'
import { moneyTicks } from './axes'

describe('F-26: the amounts beside the revenue line (DASH-5)', () => {
  test.each([
    ['the sample data', 108_400_00, ['$0', '$40K', '$80K', '$120K']],
    ['a best month on a step', 120_000_00, ['$0', '$40K', '$80K', '$120K']],
    ['a small business', 2_000_00, ['$0', '$500', '$1K', '$1.5K', '$2K']],
    ['millions', 3_100_000_00, ['$0', '$1M', '$2M', '$3M', '$4M']],
    ['nothing won', 0, ['$0', '$40', '$80', '$120']],
    ['a few cents', 50, ['$0', '$1']],
  ])('%s', (_, best, labels) => {
    expect(moneyTicks(best).map(formatShortMoney)).toEqual(labels)
  })

  it('always reaches the best month, and the line fills at least half of the chart', () => {
    for (let best = 4_00; best < 10_000_000_00; best = Math.ceil(best * 1.07)) {
      const ticks = moneyTicks(best)
      const top = ticks[ticks.length - 1]
      expect(top).toBeGreaterThanOrEqual(best)
      expect(best / top).toBeGreaterThan(0.5)
      expect(ticks.length).toBeLessThanOrEqual(5)
    }
  })

  it('never shows two steps as the same short amount', () => {
    for (let best = 4_00; best < 10_000_000_00; best = Math.ceil(best * 1.07)) {
      const labels = moneyTicks(best).map(formatShortMoney)
      expect(new Set(labels).size).toBe(labels.length)
    }
  })
})
