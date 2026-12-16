import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

import { stageInfo } from '@/features/deals/deal'
import { formatLongMonth, formatMoney, formatMonth, formatNumber, formatShortMoney } from '@/lib/format'
import { animation, chartClass, CURSOR, GRID, MARGIN, moneyTicks, MONTH_AXIS, NUMBER_TICK, VALUE_AXIS } from './axes'
import { ChartTable } from './ChartTable'
import { ChartTip, tipClass } from './ChartTip'
import type { Month } from './queries'

const SEA = stageInfo('won').color
const MIDNIGHT = 'var(--color-ink)'

/** Revenue won by month, as a line (DASH-5). The chart under it has the months' names. */
export function RevenueChart({ months }: { months: Month[] }) {
  // On a long range the dots would run into one another.
  const dot = months.length <= 24 && { r: 4, fill: SEA, stroke: MIDNIGHT, strokeWidth: 2, fillOpacity: 1 }
  const ticks = moneyTicks(Math.max(...months.map(({ revenue_won_cents }) => revenue_won_cents)))
  return (
    <section aria-labelledby="revenue-chart" className="relative">
      <h3 id="revenue-chart" className="text-sm/5 font-semibold">
        Revenue won by month
      </h3>
      <ResponsiveContainer width="100%" height={244} className={chartClass}>
        <AreaChart data={months} margin={{ ...MARGIN, top: 12, bottom: 8 }} aria-label="Revenue won by month">
          <CartesianGrid {...GRID} />
          <XAxis {...MONTH_AXIS} hide />
          <YAxis
            {...VALUE_AXIS}
            tick={NUMBER_TICK}
            tickFormatter={formatShortMoney}
            ticks={ticks}
            domain={[0, ticks[ticks.length - 1]]}
          />
          <Tooltip
            isAnimationActive={false}
            // At the top, beside the month: lower down it would cover the line.
            position={{ y: 0 }}
            cursor={{ stroke: CURSOR, strokeDasharray: '3 3' }}
            content={({ active, payload }) => active && payload?.[0] && <Tip {...(payload[0].payload as Month)} />}
          />
          <Area
            dataKey="revenue_won_cents"
            stroke={SEA}
            strokeWidth={3}
            fill={SEA}
            fillOpacity={0.16}
            dot={dot}
            activeDot={{ r: 6, fill: SEA, stroke: MIDNIGHT, strokeWidth: 2 }}
            {...animation()}
          />
        </AreaChart>
      </ResponsiveContainer>
      <ChartTable
        caption="Revenue won by month"
        columns={['Month', 'Revenue won']}
        rows={months.map(({ month, revenue_won_cents }) => [formatMonth(month), formatMoney(revenue_won_cents)])}
      />
    </section>
  )
}

function Tip({ month, revenue_won_cents, won }: Month) {
  return (
    <div className={tipClass}>
      <ChartTip
        title={formatLongMonth(month)}
        figures={[
          { label: 'Revenue won', value: formatMoney(revenue_won_cents), color: SEA },
          { label: 'Deals won', value: formatNumber(won) },
        ]}
      />
    </div>
  )
}
