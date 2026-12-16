import type { CSSProperties } from 'react'
import { cn } from 'cn'
import { toast } from 'sonner'

import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { CloseDealDialog } from './CloseDealDialog'
import { describeMove, isOpen, STAGES, type Deal, type Stage } from './deal'
import { useMoveDeal } from './queries'
import { ReopenDialog } from './ReopenDialog'

/**
 * Six joined segments, New to Lost, with the deal's stage filled in. Each moves the deal there in one
 * click (Decision 12, DEAL-5), apart from two moves that ask first: to Won or Lost (DEAL-8), and from
 * there back to an open stage, which needs a new close date (DEAL-7).
 */
export function StageBar({ deal }: { deal: Deal }) {
  const { mutateAsync: move, isPending } = useMoveDeal(deal.id)
  const asking = useRecordDialog<Stage>()

  async function moveTo(stage: Stage, close_date?: string) {
    // To the top of its column, like any change of stage made outside the board (RULE-8).
    toast.success(describeMove(await move({ stage, index: 0, close_date })))
  }

  function choose(stage: Stage) {
    if (isPending || stage === deal.stage) return
    if (!isOpen(stage) || !isOpen(deal.stage)) asking.show(stage)
    else moveTo(stage).catch(() => toast.error("Couldn't move the deal. Try again."))
  }

  return (
    <div role="group" aria-label="Stage" className="flex gap-0.5 rounded-panel bg-panel p-2 shadow-soft">
      {STAGES.map(({ id, label, color, tint, fill, onFill }) => {
        const current = id === deal.stage
        return (
          <Tooltip key={id}>
            <TooltipTrigger asChild>
              <button
                type="button"
                aria-label={current ? `${label}, the current stage` : `Move to ${label}`}
                aria-current={current || undefined}
                aria-disabled={current || isPending}
                onClick={() => choose(id)}
                className={cn(
                  'flex h-11 min-w-0 flex-1 items-center justify-center gap-2 px-2 font-medium transition-shadow duration-150 first:rounded-l-[13px] last:rounded-r-[13px] focus-visible:z-10',
                  current ? 'cursor-default! font-semibold' : 'hover:shadow-[inset_0_0_0_2px_var(--stage)]',
                )}
                style={
                  {
                    '--stage': color,
                    backgroundColor: current ? fill : tint,
                    color: current ? onFill : undefined,
                  } as CSSProperties
                }
              >
                {!current && <span aria-hidden className="size-2 shrink-0 rounded-full bg-(--stage)" />}
                {label}
              </button>
            </TooltipTrigger>
            <TooltipContent>{current ? 'Current stage' : `Move to ${label}`}</TooltipContent>
          </Tooltip>
        )
      })}
      {asking.record &&
        (isOpen(asking.record) ? (
          <ReopenDialog
            open={asking.open}
            onClose={asking.close}
            dealName={deal.name}
            stage={asking.record}
            onReopen={(closeDate) => moveTo(asking.record!, closeDate)}
          />
        ) : (
          <CloseDealDialog
            open={asking.open}
            onClose={asking.close}
            deal={deal}
            stage={asking.record}
            onConfirm={() => moveTo(asking.record!)}
          />
        ))}
    </div>
  )
}
