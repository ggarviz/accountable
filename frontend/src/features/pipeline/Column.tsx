import { memo, useMemo, type ReactNode } from 'react'
import { useDroppable } from '@dnd-kit/core'
import { SortableContext } from '@dnd-kit/sortable'

import { stageInfo, type Deal, type Stage } from '@/features/deals/deal'
import { prefersReducedMotion } from '@/lib/reducedMotion'
import { DealCard, type LiftedBy } from './DealCard'

/**
 * Six columns side by side. In a window too narrow for them, only the board scrolls sideways (5.4).
 * `relative` keeps text for screen readers, which is placed absolutely, from widening the page.
 */
export const boardClass = 'relative grid min-h-0 flex-1 grid-cols-[repeat(6,minmax(190px,1fr))] gap-3 overflow-x-auto'

type Props = {
  stage: Stage
  /** Its cards, top first, with the one being moved where it is now. */
  deals: Deal[]
  /** The card being moved, when it's in this column. */
  lifted?: { deal: Deal; by: LiftedBy }
  header: ReactNode
}

/** One stage of the board: its header, and its cards, which scroll on their own under it (5.4). */
export function Column({ stage, deals, lifted, header }: Props) {
  return (
    <ColumnFrame stage={stage} label={stageInfo(stage).label}>
      {header}
      {/* The margin and padding leave room for the focus rings and a tilted card, which scrolling would cut off. */}
      <div className="-mx-1.5 mt-1 -mb-1 flex min-h-0 flex-1 [scrollbar-width:thin] [scrollbar-color:rgb(7_59_76/0.25)_transparent] flex-col overflow-x-hidden overflow-y-auto px-1.5 py-1">
        {deals.length === 0 && <p className="pt-3 text-center text-xs text-muted-ink">No deals</p>}
        <Cards stage={stage} deals={deals} liftedId={lifted?.deal.id} liftedBy={lifted?.by} />
      </div>
    </ColumnFrame>
  )
}

type CardsProps = { stage: Stage; deals: Deal[]; liftedId?: number; liftedBy?: LiftedBy }

/** In a longer column most cards are out of sight, and sliding them all would hold up the drag. */
const SLIDING_CARDS = 30

/** Drawn again only when something in this column changes, so that a long board stays quick to drag on. */
const Cards = memo(function Cards({ stage, deals, liftedId, liftedBy }: CardsProps) {
  const ids = useMemo(() => deals.map(({ id }) => id), [deals])
  const { setNodeRef } = useDroppable({ id: stage })
  const slides = deals.length <= SLIDING_CARDS && !prefersReducedMotion()
  return (
    <SortableContext id={stage} items={ids}>
      <ul ref={setNodeRef} className="flex flex-1 flex-col gap-1.5">
        {deals.map((deal) => (
          <DealCard
            key={deal.id}
            deal={deal}
            stage={stage}
            lifted={deal.id === liftedId ? liftedBy : undefined}
            slides={slides}
          />
        ))}
      </ul>
    </SortableContext>
  )
})

/** The tinted panel of a column, also shown while the board loads. */
export function ColumnFrame({ stage, label, children }: { stage: Stage; label?: string; children: ReactNode }) {
  return (
    <section
      aria-label={label}
      className="@container flex min-h-0 min-w-0 flex-col rounded-[18px] p-2"
      style={{ backgroundColor: stageInfo(stage).tint }}
    >
      {children}
    </section>
  )
}
