import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { stageInfo } from '@/features/deals/deal'
import { formatLongMonth, formatMonth, formatNumber } from '@/lib/format'
import {
  animation,
  chartClass,
  CURSOR,
  GRID,
  MARGIN,
  MONTH_AXIS,
  monthTick,
  NUMBER_TICK,
  TICK,
  VALUE_AXIS,
} from './axes'
import { ChartTable } from './ChartTable'
import { ChartTip, Key, tipClass } from './ChartTip'
import type { Month } from './queries'

const SERIES = [
  { key: 'won', label: 'Won', color: stageInfo('won').color },
  { key: 'lost', label: 'Lost', color: stageInfo('lost').color },
] as const

/** The number of deals won and lost by month, as two bars a month (DASH-5). */
export function WonLostChart({ months }: { months: Month[] }) {
  return (
    <section aria-labelledby="won-lost-chart" className="relative">
      <header className="flex items-baseline justify-between">
        <h3 id="won-lost-chart" className="text-sm/5 font-semibold">
          Deals won and lost by month
        </h3>
        <ul className="flex gap-4 text-[12.5px] text-mist">
          {SERIES.map(({ key, label, color }) => (
            <li key={key} className="flex items-center gap-1.5">
              <Key color={color} />
              {label}
            </li>
          ))}
        </ul>
      </header>
      <ResponsiveContainer width="100%" height={132} className={chartClass}>
        <BarChart data={months} margin={MARGIN} barGap={2} aria-label="Deals won and lost by month">
          <CartesianGrid {...GRID} />
          <XAxis {...MONTH_AXIS} tick={TICK} tickFormatter={monthTick(months)} tickMargin={6} minTickGap={12} />
          <YAxis {...VALUE_AXIS} tick={NUMBER_TICK} allowDecimals={false} niceTicks="snap125" tickCount={3} />
          <Tooltip
            isAnimationActive={false}
            // Clear of the month's own bars.
            offset={20}
            cursor={{ fill: CURSOR, fillOpacity: 0.08, stroke: 'none' }}
            content={({ active, payload }) => active && payload?.[0] && <Tip {...(payload[0].payload as Month)} />}
          />
          {SERIES.map(({ key, color }) => (
            <Bar key={key} dataKey={key} fill={color} maxBarSize={12} radius={[4, 4, 0, 0]} {...animation()} />
          ))}
        </BarChart>
      </ResponsiveContainer>
      <ChartTable
        caption="Deals won and lost by month"
        columns={['Month', 'Won', 'Lost']}
        rows={months.map(({ month, won, lost }) => [formatMonth(month), formatNumber(won), formatNumber(lost)])}
      />
    </section>
  )
}

function Tip(figures: Month) {
  return (
    <div className={tipClass}>
      <ChartTip
        title={formatLongMonth(figures.month)}
        figures={SERIES.map(({ key, label, color }) => ({ label, color, value: formatNumber(figures[key]) }))}
      />
    </div>
  )
}
