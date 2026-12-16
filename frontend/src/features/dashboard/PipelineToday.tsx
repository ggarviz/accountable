import { cn } from 'cn'
import { ArrowRightIcon } from 'lucide-react'
import { Link } from 'react-router'

import { stageInfo } from '@/features/deals/deal'
import { formatCount, formatMoney, formatNumber, formatPercent } from '@/lib/format'
import { linkClass } from '@/lib/styles'
import { Panel } from './Panel'
import type { OpenPipeline } from './queries'

/** The open deals as they are today, whatever the range: their totals, and a block per stage (DASH-4). */
export function PipelineToday({ open }: { open: OpenPipeline }) {
  return (
    <Panel title="Pipeline today" className="relative">
      <div className="grid grid-cols-[210px_1fr] gap-6 xl:grid-cols-[300px_1fr] xl:gap-8">
        <div className="flex flex-col">
          <dl className="space-y-3">
            <Figure label={`Open value, ${formatCount(open.count, 'deal', 'deals')}`} value={open.value_cents} />
            <Figure label="Expected revenue" value={open.expected_cents} />
          </dl>
          <div className="mt-auto pt-3">
            <Link to="/pipeline" className={cn(linkClass, 'inline-flex items-center gap-1.5')}>
              Open the pipeline
              <ArrowRightIcon aria-hidden className="size-4" />
            </Link>
          </div>
        </div>
        {/* The blocks share their rows, so that their figures line up even when one takes two lines. */}
        <ul
          aria-label="Open stages"
          className="grid min-h-[196px] grid-rows-[1fr_auto_auto_auto] gap-x-2 xl:-mt-10"
          style={{ gridTemplateColumns: open.stages.map(blockWidth).join(' ') }}
        >
          {open.stages.map((stage) => (
            <StageBlock key={stage.stage} {...stage} />
          ))}
        </ul>
      </div>
    </Panel>
  )
}

function Figure({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <dt className="text-[13px] text-muted-ink">{label}</dt>
      <dd className="num mt-0.5 text-[22px]/8 font-medium tracking-[-0.02em] wrap-anywhere xl:text-[26px]">
        {formatMoney(value)}
      </dd>
    </div>
  )
}

type OpenStage = OpenPipeline['stages'][number]

/** As wide as the stage's share of the open value. With no deals, or few, it stays wide enough to read (5.4). */
function blockWidth({ count, value_cents }: OpenStage): string {
  return `minmax(${count > 0 ? 158 : 116}px, ${Math.max(value_cents, 1)}fr)`
}

/** A stage in its color, with its figures. With no deals, only its name and $0.00. */
function StageBlock({ stage, count, value_cents, expected_cents, share_percent }: OpenStage) {
  const { label, fill, onFill, inset } = stageInfo(stage)
  return (
    <li
      className="row-span-4 grid grid-cols-[minmax(0,1fr)] grid-rows-subgrid rounded-2xl px-4 pt-4 pb-3.5"
      style={{ backgroundColor: fill, color: onFill }}
    >
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-[15px]/6 font-semibold">{label}</h3>
        {count > 0 && (
          <span className={cn('num mt-0.5 rounded-full px-2 text-xs/5 font-medium', inset)}>
            {formatNumber(count)}
            <span className="sr-only">{count === 1 ? ' deal' : ' deals'}</span>
          </span>
        )}
      </div>
      <div className="@container pt-4">
        <p className="num text-[17px]/7 font-medium tracking-[-0.02em] wrap-anywhere @min-[150px]:text-[22px]">
          {formatMoney(value_cents)}
        </p>
      </div>
      {count > 0 && (
        <>
          <p className="mt-1 text-[13px]/5">
            Expected <span className="num text-[12.5px] wrap-anywhere">{formatMoney(expected_cents)}</span>
          </p>
          <div className="mt-2.5 flex items-center gap-2">
            <span aria-hidden className="relative h-1 flex-1 overflow-hidden rounded-full">
              <span className="absolute inset-0 bg-current opacity-20" />
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-current"
                style={{ width: `${share_percent}%` }}
              />
            </span>
            <span className="num text-[12.5px]/5">
              {formatPercent(share_percent)}
              <span className="sr-only"> of open value</span>
            </span>
          </div>
        </>
      )}
    </li>
  )
}
