import type { ReactNode } from 'react'

import { formatMoney, formatMonth } from '@/lib/format'
import type { Dashboard } from './queries'
import { describeRange } from './range'
import { RevenueChart } from './RevenueChart'
import { WinRateBar } from './WinRateBar'
import { WonLostChart } from './WonLostChart'

/** What was won and lost in the range, on Midnight: its figures, and the same by month (DASH-3, DASH-5). */
export function RevenuePanel({ range, results, months }: Pick<Dashboard, 'range' | 'results' | 'months'>) {
  const { revenue_won_cents, average_won_cents, best_month } = results
  const revenue = formatMoney(revenue_won_cents)
  return (
    <section
      aria-label="Results"
      className="grid grid-cols-[300px_1fr] gap-8 rounded-hero bg-ink px-[34px] pt-8 pb-6 text-white xl:grid-cols-[360px_1fr] xl:gap-11"
    >
      <div className="@container flex flex-col">
        <h2 className="text-[15px]/5 font-medium text-mist">Revenue won</h2>
        {/* 54 px, or as large as fits: a character of this font is 0.57 of its size wide. */}
        <p
          className="num mt-2.5 leading-[62px] font-medium tracking-[-0.03em]"
          style={{ fontSize: `min(54px, ${100 / (revenue.length * 0.57)}cqw)` }}
        >
          {revenue}
        </p>
        <p className="mt-1 mb-7.5 font-serif text-[21px]/7 text-mist italic">{describeRange(range)}</p>
        <WinRateBar {...results} />
        <dl className="mt-auto grid grid-cols-2 gap-4 pt-6">
          <Tile label="Average deal won">{average_won_cents !== null && formatMoney(average_won_cents)}</Tile>
          <Tile label="Best month" note={best_month && formatMoney(best_month.revenue_won_cents)}>
            {best_month && formatMonth(best_month.month)}
          </Tile>
        </dl>
      </div>
      <div className="min-w-0 space-y-1">
        <RevenueChart months={months} />
        <WonLostChart months={months} />
      </div>
    </section>
  )
}

/** A figure that only exists once a deal was won (DASH-3). */
function Tile({ label, note, children }: { label: string; note?: string | null; children: ReactNode }) {
  return (
    <div className="rounded-[14px] bg-mist/8 px-4 py-3.5">
      <dt className="text-[12.5px]/5 text-mist">{label}</dt>
      {children ? (
        <dd className="num mt-1.5 text-[15px]/6 font-medium wrap-anywhere xl:text-lg/6">{children}</dd>
      ) : (
        <dd className="mt-1.5 text-base/6">None yet</dd>
      )}
      {note && <dd className="num mt-0.5 text-[12.5px]/5 text-mist wrap-anywhere">{note}</dd>}
    </div>
  )
}
