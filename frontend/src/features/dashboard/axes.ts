/** What the two monthly charts share, so that their months line up one above the other (5.6). */

import { formatMonth, formatShortMonth } from '@/lib/format'
import { prefersReducedMotion } from '@/lib/reducedMotion'
import type { Month } from './queries'

const MIST = '#CDD8DB'

/** Room for the focus ring under the chart's heading. */
export const chartClass = 'mt-1.5 [&_svg]:rounded-sm'

export const GRID = { vertical: false, stroke: MIST, strokeOpacity: 0.14 }
export const MARGIN = { top: 8, right: 10, bottom: 0, left: 0 }

/** Every month in the middle of a band as wide as the others, on the line as on the bars. */
export const MONTH_AXIS = { dataKey: 'month', scale: 'band', tickLine: false, axisLine: false } as const
export const VALUE_AXIS = { width: 56, interval: 0, tickLine: false, axisLine: false, tickMargin: 4 } as const
export const TICK = { fill: MIST, fontSize: 12 }
export const NUMBER_TICK = { ...TICK, fontFamily: 'var(--font-mono)' }
export const CURSOR = MIST

/**
 * The amounts beside the revenue line, in cents: up to four steps from zero, the last one at or just above
 * the best month, so the line fills its chart. Each step is 1, 2, 4 or 5 of something, so a short amount
 * such as "$1.2M" is never rounded.
 */
export function moneyTicks(best: number): number[] {
  // With nothing won, it still needs a scale. Below a dollar, the short amounts would all be the same.
  const atLeast = Math.max((best || 100_00) / 4, 1_00)
  const unit = 10 ** Math.floor(Math.log10(atLeast))
  const step = [1, 2, 4, 5, 10].map((times) => times * unit).find((size) => size >= atLeast)!
  const steps = Math.ceil((best || 100_00) / step)
  return Array.from({ length: steps + 1 }, (_, index) => index * step)
}

/** "Mar" while that says which month it is, and "Mar 2026" in a range longer than a year. */
export function monthTick(months: Month[]): (month: string) => string {
  return months.length > 12 ? formatMonth : formatShortMonth
}

/** Short, and none with reduced motion (A11Y-6). */
export function animation() {
  return { isAnimationActive: !prefersReducedMotion(), animationDuration: 300 }
}
