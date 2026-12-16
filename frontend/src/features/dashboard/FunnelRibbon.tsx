import { useState } from 'react'

import { EmptyState } from '@/components/EmptyState'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { stageInfo } from '@/features/deals/deal'
import { formatCount, formatMoney, formatNumber, formatPercent } from '@/lib/format'
import { ChartTable } from './ChartTable'
import { ChartTip, tipClass } from './ChartTip'
import type { FunnelStage } from './queries'

const HEIGHT = 256
/** The focus ring of the tallest bar needs a little room. */
const TALLEST = HEIGHT - 8
/** So that a stage with no value still has a bar to point at. */
const SHORTEST = 6
/** A bar's share of its stage's width. */
const BAR = 0.29

/**
 * The deals created in the range, as a ribbon from New to Won (DASH-6, 5.6). Each bar is as tall as the
 * value that reached its stage, and each band says how many of the deals went on.
 *
 * Every place across is a percentage, so the drawing fits any width without being measured.
 */
export function FunnelRibbon({ funnel }: { funnel: FunnelStage[] }) {
  if (funnel.every(({ count }) => count === 0)) return <EmptyState>No deals were created in these months.</EmptyState>

  const column = 100 / funnel.length
  const largest = Math.max(...funnel.map(({ value_cents }) => value_cents))
  const bars = funnel.map((figures, index) => ({
    ...figures,
    ...stageInfo(figures.stage),
    left: column * (index + (1 - BAR) / 2),
    height: largest > 0 ? Math.max(SHORTEST, TALLEST * (figures.value_cents / largest)) : SHORTEST,
  }))
  const width = column * BAR

  return (
    <div className="relative">
      <svg role="group" aria-label="Funnel" width="100%" height={HEIGHT} className="block overflow-visible">
        {bars.slice(1).map((bar, index) => {
          const before = bars[index]
          const from = before.left + width
          return (
            <svg
              key={bar.stage}
              aria-hidden
              x={`${from}%`}
              width={`${bar.left - from}%`}
              height={HEIGHT}
              viewBox={`0 0 100 ${HEIGHT}`}
              preserveAspectRatio="none"
            >
              <path data-band={bar.stage} d={bandPath(before.height, bar.height)} fill={bar.color} opacity={0.2} />
            </svg>
          )
        })}
        {bars.slice(1).map(
          (bar) =>
            bar.share_from_previous_percent !== null && (
              <text
                key={bar.stage}
                aria-hidden
                x={`${bar.left - (column - width) / 2}%`}
                y={HEIGHT / 2}
                dominantBaseline="central"
                textAnchor="middle"
                className="num fill-ink text-[13px] font-semibold"
              >
                {formatPercent(bar.share_from_previous_percent)}
              </text>
            ),
        )}
        {bars.map((bar) => (
          <FunnelBar key={bar.stage} {...bar} width={width} />
        ))}
      </svg>
      {/* The table below says the same to screen readers. */}
      <div aria-hidden className="grid pt-3 text-center" style={{ gridTemplateColumns: `repeat(${bars.length}, 1fr)` }}>
        {bars.map(({ stage, label, count, value_cents }) => (
          <div key={stage} className="min-w-0 px-1">
            <p className="font-semibold">{label}</p>
            <p className="num mt-0.5 text-[12.5px]/5 wrap-anywhere">{formatMoney(value_cents)}</p>
            <p className="text-xs/5 text-muted-ink">{formatCount(count, 'deal', 'deals')}</p>
          </div>
        ))}
      </div>
      <ChartTable
        caption="Deals that reached each stage"
        columns={['Stage', 'Value', 'Deals', 'Went on from the stage before']}
        rows={bars.map(({ label, value_cents, count, share_from_previous_percent: share }) => [
          label,
          formatMoney(value_cents),
          formatNumber(count),
          share === null ? '–' : formatPercent(share),
        ])}
      />
    </div>
  )
}

type BarProps = FunnelStage & { label: string; color: string; left: number; width: number; height: number }

/** A stage's bar, with a tooltip while it's pointed at or has the focus (A11Y-5). */
function FunnelBar({ label, color, count, value_cents, left, width, height }: BarProps) {
  const [pointedAt, setPointedAt] = useState(false)
  // Radix closes a tooltip when the page scrolls, which reaching a bar with the keyboard can do.
  const [focused, setFocused] = useState(false)
  return (
    <Tooltip delayDuration={0} open={pointedAt || focused} onOpenChange={setPointedAt}>
      <TooltipTrigger asChild>
        <rect
          tabIndex={0}
          role="img"
          aria-label={`${label}: ${formatMoney(value_cents)}, ${formatCount(count, 'deal', 'deals')}`}
          onFocus={(event) => setFocused(event.currentTarget.matches(':focus-visible'))}
          onBlur={() => setFocused(false)}
          x={`${left}%`}
          y={(HEIGHT - height) / 2}
          width={`${width}%`}
          height={height}
          rx={Math.min(8, height / 2)}
          fill={color}
        />
      </TooltipTrigger>
      <TooltipContent className={tipClass} onEscapeKeyDown={() => setFocused(false)}>
        <ChartTip
          title={label}
          figures={[
            { label: 'Value', value: formatMoney(value_cents), color },
            { label: 'Deals', value: formatNumber(count) },
          ]}
        />
      </TooltipContent>
    </Tooltip>
  )
}

/** A curved band between two bars of these heights, across a box 100 wide. */
function bandPath(before: number, after: number): string {
  const [top, nextTop] = [(HEIGHT - before) / 2, (HEIGHT - after) / 2]
  const [bottom, nextBottom] = [HEIGHT - top, HEIGHT - nextTop]
  return `M0,${top} C50,${top} 50,${nextTop} 100,${nextTop} L100,${nextBottom} C50,${nextBottom} 50,${bottom} 0,${bottom} Z`
}
