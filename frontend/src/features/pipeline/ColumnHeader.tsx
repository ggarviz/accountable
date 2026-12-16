import { cn } from 'cn'
import { PlusIcon } from 'lucide-react'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { stageInfo, type Stage } from '@/features/deals/deal'
import { formatMoney, formatNumber, formatPercent } from '@/lib/format'
import { shareOf, type Totals } from './board'

/**
 * Behind the count and the button: lighter or darker than the stage's color, whichever keeps the count
 * above AA. Most of these colors have no contrast to spare (5.2).
 */
const INSET: Record<Stage, string> = {
  new: 'bg-white/35',
  qualified: 'bg-white/35',
  proposal: 'bg-ink/25',
  negotiation: 'bg-white/20',
  won: 'bg-white/35',
  lost: 'bg-ink/25',
}

type Props = {
  stage: Stage
  totals: Totals
  /** The value of every open deal, for the stage's share of it. */
  openValue: number
  onAdd: () => void
}

/** A solid block in the stage's color, with the column's totals (5.5, PIPE-3). */
export function ColumnHeader({ stage, totals, openValue, onAdd }: Props) {
  const { label, open, fill, onFill } = stageInfo(stage)
  const inset = INSET[stage]
  const share = shareOf(totals.value, openValue)

  return (
    // A little tighter in the narrowest columns, so "Negotiation" still fits.
    <header className="shrink-0 rounded-[13px] px-3.5 py-3 @max-[210px]:px-3" style={{ backgroundColor: fill, color: onFill }}>
      <div className="flex items-center gap-2 @max-[210px]:gap-[5px]">
        <h2 className="truncate text-[17px]/[22px] font-bold tracking-[-0.01em] @max-[210px]:text-[15px]">{label}</h2>
        <span className={cn('num rounded-full px-2 text-xs/5 font-semibold @max-[210px]:px-1.5', inset)}>
          {formatNumber(totals.count)}
          <span className="sr-only">{totals.count === 1 ? ' deal' : ' deals'}</span>
        </span>
        <Tooltip>
          <TooltipTrigger asChild>
            <button
              type="button"
              aria-label={`Add deal to ${label}`}
              onClick={onAdd}
              className={cn(
                'ml-auto grid size-7 shrink-0 place-items-center rounded-[9px] transition-shadow duration-150 hover:shadow-[inset_0_0_0_1.5px_currentColor]',
                inset,
              )}
            >
              <PlusIcon className="size-4" strokeWidth={2.5} />
            </button>
          </TooltipTrigger>
          <TooltipContent>Add deal</TooltipContent>
        </Tooltip>
      </div>
      <p className="num mt-2.5 text-xl/[26px] font-medium tracking-[-0.02em] wrap-anywhere @max-[210px]:text-lg/[26px]">{formatMoney(totals.value)}</p>
      <p className="mt-px text-[12.5px]/5">
        Expected <span className="num text-xs">{formatMoney(totals.expected)}</span>
      </p>
      <div className="mt-2 flex h-5 items-center gap-2.5 text-xs whitespace-nowrap">
        {open ? `${formatPercent(share)} of open value` : `Closed and ${stage}`}
        {open && (
          <span aria-hidden className="relative h-1 flex-1 overflow-hidden rounded-full">
            <span className="absolute inset-0 bg-current opacity-20" />
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-current transition-[width] duration-200"
              style={{ width: `${share}%` }}
            />
          </span>
        )}
      </div>
    </header>
  )
}
