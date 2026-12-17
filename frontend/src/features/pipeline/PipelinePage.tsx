import { EmptyState } from '@/components/EmptyState'
import { Skeleton } from '@/components/ui/skeleton'
import { STAGES } from '@/features/deals/deal'
import { useForgetLeaving } from '@/features/deals/openedCard'
import { useDeals } from '@/features/deals/queries'
import { BoardHeader } from './BoardHeader'
import { boardClass, ColumnFrame } from './Column'
import { DealBoard } from './DealBoard'

/** Every deal on one board, which fills the window under the top bar (PIPE, 5.4). */
export function PipelinePage() {
  const { data: deals, isError } = useDeals()
  useForgetLeaving()
  return (
    // 8rem is the top bar with its margins, and 24 px under the board, as above it.
    <div className="-mb-4 flex h-[calc(100dvh-8rem)] min-h-[460px] flex-col gap-4">
      <BoardHeader deals={deals} failed={isError} />
      {deals ? <DealBoard /> : isError ? <FailedBoard /> : <LoadingBoard />}
    </div>
  )
}

function FailedBoard() {
  return (
    <div className="rounded-panel bg-panel shadow-soft">
      <EmptyState>Couldn't load the deals.</EmptyState>
    </div>
  )
}

function LoadingBoard() {
  return (
    <div aria-busy className={boardClass}>
      {STAGES.map(({ id }) => (
        <ColumnFrame key={id} stage={id}>
          <Skeleton className="h-[140px] shrink-0 rounded-[13px] bg-white/60" />
          <Skeleton className="mt-2 h-[102px] shrink-0 rounded-card bg-white/60" />
          <Skeleton className="mt-1.5 h-[102px] shrink-0 rounded-card bg-white/60" />
        </ColumnFrame>
      ))}
    </div>
  )
}
