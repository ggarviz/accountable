/** The dashboard's date range (DASH-2): its choices, its months, and how the page address keeps it. */

import { format, subMonths, subYears } from 'date-fns'

import { formatLongMonth, formatMonth } from '@/lib/format'

/** The first and last month, such as "2026-01" and "2026-12". */
export type Months = { from: string; to: string }

type Preset = 'last-12-months' | 'this-year' | 'last-year'
export type Choice = Preset | 'custom'
export type Range = Months & { choice: Choice }

export const CHOICES: { id: Choice; label: string }[] = [
  { id: 'last-12-months', label: 'Last 12 months' },
  { id: 'this-year', label: 'This year' },
  { id: 'last-year', label: 'Last year' },
  { id: 'custom', label: 'Custom' },
]

const monthOf = (date: Date) => format(date, 'yyyy-MM')

function presetMonths(choice: Preset, today: Date): Months {
  if (choice === 'last-12-months') return { from: monthOf(subMonths(today, 11)), to: monthOf(today) }
  const year = format(choice === 'this-year' ? today : subYears(today, 1), 'yyyy')
  return { from: `${year}-01`, to: `${year}-12` }
}

/** The range after a choice. Custom starts from the months already shown. */
export function chooseRange(choice: Choice, shown: Months, today = new Date()): Range {
  const { from, to } = choice === 'custom' ? shown : presetMonths(choice, today)
  return { choice, from, to }
}

/** Years are limited, so that a year half typed, such as 0020, isn't taken for a month. */
const MONTH = /^(19|20)\d\d-(0[1-9]|1[0-2])$/

/** Why these months can't be shown, if they can't. `typing` is true for a month that isn't complete yet. */
export function problemWith({ from, to }: Months): { text: string; typing: boolean } | undefined {
  if (!MONTH.test(from) || !MONTH.test(to)) {
    return { text: 'Enter two months from 1900 to 2099.', typing: true }
  }
  if (from > to) return { text: "The first month can't be after the last.", typing: false }
}

/** The range in the page address. Anything it can't read is the default, the last 12 months. */
export function readRange(address: URLSearchParams, today = new Date()): Range {
  const custom = { from: address.get('from') ?? '', to: address.get('to') ?? '' }
  if (!problemWith(custom)) return { choice: 'custom', ...custom }
  const named = address.get('range')
  const choice = named === 'this-year' || named === 'last-year' ? named : 'last-12-months'
  return { choice, ...presetMonths(choice, today) }
}

/** The address for a range. The default has none, and a preset keeps its name, so it moves on with the calendar. */
export function writeRange({ choice, from, to }: Range): URLSearchParams {
  if (choice === 'custom') return new URLSearchParams({ from, to })
  return new URLSearchParams(choice === 'last-12-months' ? {} : { range: choice })
}

/** "from January to December 2026", "from April 2025 to March 2026", "in December 2026" */
export function describeRange({ from, to }: Months): string {
  if (from === to) return `in ${formatLongMonth(to)}`
  const start = formatLongMonth(from)
  const sameYear = from.slice(0, 4) === to.slice(0, 4)
  return `from ${sameYear ? start.split(' ')[0] : start} to ${formatLongMonth(to)}`
}

/** "Jan 2026 – Dec 2026", or "Dec 2026" for one month */
export function shortRange({ from, to }: Months): string {
  return from === to ? formatMonth(to) : `${formatMonth(from)} – ${formatMonth(to)}`
}
