/** What the two monthly charts share, so that their months line up one above the other (5.6). */

import { formatMonth, formatShortMonth } from '@/lib/format'
import { prefersReducedMotion } from '@/lib/reducedMotion'
import type { Month } from './queries'

const MIST = '#CDD8DB'

/** Room for the focus ring under the chart's heading. */
export const chartClass = 'mt-1.5 [&_svg]:rounded-sm'

export const GRID = { vertical: false, stroke: MIST, strokeOpacity: 0.14 }
/** Half of the last month's name fits on the right. */
export const MARGIN = { top: 12, right: 26, bottom: 0, left: 0 }

/** Every month in the middle of a band as wide as the others, on the line as on the bars. */
export const MONTH_AXIS = { dataKey: 'month', scale: 'band', tickLine: false, axisLine: false } as const
/** Its steps are always 1, 2 or 5 of something, so a short amount such as "$1.5M" is never rounded. */
export const VALUE_AXIS = {
  width: 56,
  interval: 0,
  niceTicks: 'snap125',
  tickLine: false,
  axisLine: false,
  tickMargin: 8,
} as const
export const TICK = { fill: MIST, fontSize: 12 }
export const NUMBER_TICK = { ...TICK, fontFamily: 'var(--font-mono)' }
export const CURSOR = MIST

/** "Mar" while that says which month it is, and "Mar 2026" in a range longer than a year. */
export function monthTick(months: Month[]): (month: string) => string {
  return months.length > 12 ? formatMonth : formatShortMonth
}

/** Short, and none with reduced motion (A11Y-6). */
export function animation() {
  return { isAnimationActive: !prefersReducedMotion(), animationDuration: 300 }
}
