/** Amounts, dates and counts as the app shows them (FMT), and typed amounts read into cents. */

import { addDays, format, parseISO } from 'date-fns'

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const shortMoney = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  notation: 'compact',
  maximumFractionDigits: 1,
})
const wholeNumber = new Intl.NumberFormat('en-US')
const date = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
const time = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' })
const month = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' })
const shortMonth = new Intl.DateTimeFormat('en-US', { month: 'short' })
const longMonth = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' })
const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

/** "$1,234.56" */
export function formatMoney(cents: number): string {
  return money.format(cents / 100)
}

/** "$40K", for chart axes */
export function formatShortMoney(cents: number): string {
  return shortMoney.format(cents / 100)
}

/** "50%" */
export function formatPercent(percent: number): string {
  return `${percent}%`
}

/** "1,230" */
export function formatNumber(value: number): string {
  return wholeNumber.format(value)
}

/** "1 deal", "1,230 deals" */
export function formatCount(count: number, one: string, many: string): string {
  return `${formatNumber(count)} ${count === 1 ? one : many}`
}

/**
 * "Dec 15, 2026", from a date such as "2026-12-15" or a time in UTC.
 *
 * A date with no time is read as a local date. `new Date("2026-12-15")` would be midnight UTC, which
 * is still December 14 in the Americas.
 */
export function formatDate(iso: string): string {
  return date.format(parseISO(iso))
}

/** "Dec 15, 2026, 2:30 PM", in the computer's time zone, from a time in UTC */
export function formatDateTime(iso: string): string {
  const moment = parseISO(iso)
  // Intl puts a narrow no-break space before PM.
  return `${date.format(moment)}, ${time.format(moment).replace(/\s/g, ' ')}`
}

/** "Mar 2026", from "2026-03" */
export function formatMonth(yearMonth: string): string {
  return month.format(parseISO(yearMonth))
}

/** "Mar", from "2026-03", for chart axes */
export function formatShortMonth(yearMonth: string): string {
  return shortMonth.format(parseISO(yearMonth))
}

/** "March 2026", from "2026-03" */
export function formatLongMonth(yearMonth: string): string {
  return longMonth.format(parseISO(yearMonth))
}

/** Today, as "Tuesday, December 15" */
export function formatToday(): string {
  return weekday.format(new Date())
}

/** "Today", "In 3 days" or "5 days overdue", from a number of days that is negative when overdue */
export function formatDaysAway(days: number): string {
  if (days === 0) return 'Today'
  if (days > 0) return `In ${formatCount(days, 'day', 'days')}`
  return `${formatCount(-days, 'day', 'days')} overdue`
}

/** The date this many days from today, as "2026-12-15", in the computer's time zone */
export function daysFromToday(days: number): string {
  return format(addDays(new Date(), days), 'yyyy-MM-dd')
}

/** A time in UTC as a date and time box takes it, "2026-12-15T14:30", in the computer's time zone. Now, if none is given. */
export function dateTimeToEdit(iso?: string): string {
  return format(iso === undefined ? new Date() : parseISO(iso), "yyyy-MM-dd'T'HH:mm")
}

/** What a date and time box holds, as a time in UTC: "2026-12-15T22:30:00.000Z" */
export function parseDateTime(text: string): string {
  return parseISO(text).toISOString()
}

const TYPED_AMOUNT = /^\$?\s*(\d{1,3}(?:,\d{3})+|\d+)(?:\.(\d{1,2}))?$/

/** A typed amount, such as "1234.56" or "1,234.56", in cents. Null when it isn't an amount of zero or more. */
export function parseMoney(text: string): number | null {
  const match = TYPED_AMOUNT.exec(text.trim())
  if (!match) return null
  const [, dollars, cents = ''] = match
  const total = Number(dollars.replaceAll(',', '')) * 100 + Number(cents.padEnd(2, '0'))
  return Number.isSafeInteger(total) ? total : null
}

/** Cents as an amount to edit: "1,234.56", with no currency sign */
export function moneyToEdit(cents: number): string {
  return formatMoney(cents).replace('$', '')
}
