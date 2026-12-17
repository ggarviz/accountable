import { memo, useMemo, type Ref } from 'react'
import { useSortable, type AnimateLayoutChanges } from '@dnd-kit/sortable'
import { cn } from 'cn'
import { Link } from 'react-router'

import type { Deal, Stage } from '@/features/deals/deal'
import { LatePill } from '@/features/deals/LatePill'
import { rememberOpened } from '@/features/deals/openedCard'
import { formatDate, formatMoney, formatPercent } from '@/lib/format'

/** How a card is being moved. */
export type LiftedBy = 'pointer' | 'keyboard'

/** The id of a card's link. It stays the same when the card changes column, which makes a new element. */
export function cardId(dealId: number): string {
  return `deal-card-${dealId}`
}

// The scroll margins bring the column's edge into view with the card, when the board scrolls to it.
const cardClass = 'block scroll-mx-4 scroll-my-1 rounded-card bg-panel px-3 py-2.5 select-none'
const liftedClass = '-rotate-[1.5deg] shadow-[0_18px_36px_rgb(7_59_76/0.22),0_2px_6px_rgb(7_59_76/0.12)]'

type Props = {
  deal: Deal
  /** The column it's shown in, which isn't the deal's stage while it moves. */
  stage: Stage
  lifted?: LiftedBy
  /** Whether it slides to make room for another. Not with reduced motion (A11Y-6). */
  slides: boolean
}

/**
 * A deal on the board: a link to its page (PIPE-5) that can be moved.
 *
 * While it moves, its place shows as an outline. With the keyboard the card lifts over that outline.
 * With the pointer it's drawn by CardInHand, and the link stays, unseen, to keep the focus.
 */
export function DealCard({ deal, stage, lifted, slides }: Props) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition } = useSortable({
    id: deal.id,
    data: useMemo(() => ({ stage }), [stage]),
    transition: slides ? SLIDE : null,
    animateLayoutChanges: slides ? whileMoving : never,
  })
  return (
    <li
      ref={setNodeRef}
      style={{ transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, transition }}
      className={cn('rounded-card', lifted && 'bg-white/45 shadow-[inset_0_0_0_2px_rgb(7_59_76/0.28)]')}
    >
      <CardLink
        ref={setActivatorNodeRef}
        deal={deal}
        lifted={lifted}
        listeners={listeners}
        describedBy={attributes['aria-describedby']}
      />
    </li>
  )
}

const SLIDE = { duration: 180, easing: 'ease' }
/** By itself, dnd-kit would slide the cards only for its own way of sorting. */
const whileMoving: AnimateLayoutChanges = ({ isSorting, wasDragging }) => isSorting || wasDragging
const never: AnimateLayoutChanges = () => false

type CardLinkProps = Pick<Props, 'deal' | 'lifted'> &
  Pick<ReturnType<typeof useSortable>, 'listeners'> & { ref: Ref<HTMLAnchorElement>; describedBy: string }

/** Apart from DealCard, which dnd-kit draws again for every card whenever one changes column. */
const CardLink = memo(function CardLink({ ref, deal, lifted, listeners, describedBy }: CardLinkProps) {
  return (
    <Link
      ref={ref}
      id={cardId(deal.id)}
      to={`/deals/${deal.id}`}
      draggable={false}
      onClick={() => rememberOpened(deal.id)}
      aria-describedby={describedBy}
      {...listeners}
      className={cn(
        cardClass,
        !lifted &&
          'cursor-grab shadow-[0_1px_2px_rgb(7_59_76/0.06)] transition-shadow duration-150 hover:shadow-[0_2px_8px_rgb(7_59_76/0.14)]',
        lifted === 'keyboard' && cn(liftedClass, 'relative z-10 -translate-y-1 outline-2 outline-offset-2 outline-focus'),
        lifted === 'pointer' && 'opacity-0',
      )}
    >
      <CardText deal={deal} />
    </Link>
  )
})

/** The card under the pointer while it's dragged. It straightens as it settles into its place. */
export function CardInHand({ deal }: { deal: Deal }) {
  return (
    <div
      className={cn(cardClass, liftedClass, 'cursor-grabbing transition-[rotate] duration-150 in-[.settling]:rotate-0')}
    >
      <CardText deal={deal} />
    </div>
  )
}

function CardText({ deal }: { deal: Deal }) {
  return (
    <>
      <h3 className="text-[13.5px]/[18px] font-semibold wrap-anywhere">{deal.name}</h3>
      {deal.organization_name && (
        <p className="text-xs/[18px] wrap-anywhere text-muted-ink">{deal.organization_name}</p>
      )}
      <p className="num mt-1.5 flex flex-wrap items-center justify-between gap-x-1.5">
        <span className="text-[13px] font-semibold">{formatMoney(deal.value_cents)}</span>
        <span className="text-[11.5px] font-medium text-muted-ink">{formatPercent(deal.probability)}</span>
      </p>
      <p className="num mt-0.5 flex flex-wrap items-center justify-between gap-x-1.5 text-[11.5px]/5">
        <span className={deal.late ? 'font-medium text-raspberry-ink' : 'text-muted-ink'}>
          {formatDate(deal.close_date)}
        </span>
        {deal.late && <LatePill days={deal.days_late} />}
      </p>
    </>
  )
}
