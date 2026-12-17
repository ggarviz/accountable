import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'
import {
  defaultDropAnimationSideEffects,
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type Collision,
  type CollisionDetection,
  type DragEndEvent,
  type DragMoveEvent,
  type DragStartEvent,
  type DropAnimation,
} from '@dnd-kit/core'
import { toast } from 'sonner'

import { asksFirst, describeMove, MOVE_FAILED, STAGES, type Deal, type Stage } from '@/features/deals/deal'
import { DealForm } from '@/features/deals/DealForm'
import { MoveDialog } from '@/features/deals/MoveDialog'
import { takeRemembered } from '@/features/deals/openedCard'
import { useDeals } from '@/features/deals/queries'
import { prefersReducedMotion } from '@/lib/reducedMotion'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { cancelled, dropped, INSTRUCTIONS, movedOver, pickedUp } from './announcements'
import { columnsOf, openTotals, placeOf, samePlace, showAt, totalsOf, type Place } from './board'
import { boardClass, Column } from './Column'
import { ColumnHeader } from './ColumnHeader'
import { CardInHand, cardId, type LiftedBy } from './DealCard'
import { placeAfterKey } from './keyboard'
import { KeyHint } from './KeyHint'
import { useBoardMove } from './queries'

/** A card being moved, and the place it's over now. */
type Lift = {
  deal: Deal
  by: LiftedBy
  to: Place
  /** Whether it has been over another place, so what's said next isn't "Picked up" again. */
  moved: boolean
  /** How many other cards each column has. */
  others: Record<Stage, number>
}

const KEYS = { start: ['Space'], end: ['Space'], cancel: ['Escape'] }
/** The arrows would scroll, Enter would open the deal, and Tab would leave the card behind. */
const KEPT_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'NumpadEnter', 'Tab']

const SETTLE: DropAnimation = {
  duration: 180,
  easing: 'ease',
  // The card's place stays empty until the card gets there.
  sideEffects: defaultDropAnimationSideEffects({
    className: { dragOverlay: 'settling' },
    styles: { active: { opacity: '0' } },
  }),
}

/**
 * The six columns, and moving cards between them (PIPE-1 to PIPE-7).
 *
 * A card in motion is a place: a column and an index. The arrow keys change it directly, and the
 * pointer through `placeUnderPointer`. The columns show the card at that place, so what's on the screen
 * is always where it will land. The totals only change once it's dropped.
 */
export function DealBoard() {
  // Read here and not passed in: a drop lets go of the card and changes the list in the same moment, and
  // both must show in the same render.
  const { data: deals = [], isFetching } = useDeals()
  const move = useBoardMove()
  const [lift, setLift] = useState<Lift | null>(null)
  const asking = useRecordDialog<{ deal: Deal; to: Place }>()
  const adding = useRecordDialog<Stage>()
  const [said, setSaid] = useState('')

  // The card stays where it was dropped while a dialog asks about the move.
  const held = lift ?? (asking.open ? asking.record : undefined)
  const heldDeal = held && deals.find(({ id }) => id === held.deal.id)
  const columns = useMemo(() => columnsOf(deals), [deals])
  const shown = held && heldDeal ? showAt(columns, heldDeal, held.to) : columns
  const openValue = openTotals(deals).value

  useReturnToCard(deals, isFetching)
  useFollowFocus(lift)
  useMoveKeys(lift?.by === 'keyboard', setLift)

  const sensors = useSensors(
    // So that a click still opens the deal.
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    // The arrows are read by useMoveKeys, which moves the card by place, so dnd-kit has nothing to move.
    useSensor(KeyboardSensor, { keyboardCodes: KEYS, coordinateGetter: () => undefined }),
  )

  function pickUp({ active, activatorEvent }: DragStartEvent) {
    const deal = deals.find(({ id }) => id === active.id)
    if (!deal) return
    const others = Object.fromEntries(
      STAGES.map(({ id }) => [id, columns[id].length - (id === deal.stage ? 1 : 0)]),
    ) as Record<Stage, number>
    const by = activatorEvent instanceof KeyboardEvent ? 'keyboard' : 'pointer'
    setLift({ deal, by, to: placeOf(deal), moved: false, others })
  }

  function moveByPointer({ collisions }: DragMoveEvent) {
    const to = placeIn(collisions)
    if (to) setLift((current) => current && liftTo(current, to))
  }

  function drop({ collisions }: DragEndEvent) {
    if (!lift) return
    const { deal } = lift
    const to = placeIn(collisions) ?? lift.to
    setLift(null)
    if (asksFirst(deal.stage, to.stage)) {
      asking.show({ deal, to })
      setSaid('')
      return
    }
    sayDropped(deal, to)
    if (!samePlace(to, placeOf(deal))) save(deal, to).catch(() => toast.error(MOVE_FAILED))
  }

  function putBack(deal: Deal) {
    setLift(null)
    setSaid(cancelled(deal.name, deal.stage))
  }

  async function save(deal: Deal, { stage, index }: Place, close_date?: string) {
    const reply = await move(deal, { stage, index, close_date })
    if (stage !== deal.stage) toast.success(describeMove(reply))
  }

  function sayDropped(deal: Deal, to: Place) {
    setSaid(dropped(deal.name, to, shown[to.stage].length))
  }

  return (
    <>
      <DndContext
        sensors={sensors}
        collisionDetection={placeUnderPointer}
        accessibility={ACCESSIBILITY}
        onDragStart={pickUp}
        onDragMove={moveByPointer}
        onDragEnd={drop}
        onDragCancel={() => lift && putBack(lift.deal)}
      >
        <div className={boardClass}>
          {STAGES.map(({ id: stage }) => (
            <Column
              key={stage}
              stage={stage}
              deals={shown[stage]}
              lifted={lift?.to.stage === stage ? lift : undefined}
              header={
                <ColumnHeader
                  stage={stage}
                  totals={totalsOf(columns[stage])}
                  openValue={openValue}
                  onAdd={() => adding.show(stage)}
                />
              }
            />
          ))}
        </div>
        <DragOverlay zIndex={40} dropAnimation={prefersReducedMotion() ? null : SETTLE}>
          {lift?.by === 'pointer' && <CardInHand deal={lift.deal} />}
        </DragOverlay>
      </DndContext>

      <div aria-live="assertive" aria-atomic="true" className="sr-only">
        {lift ? sayLifted(lift) : said}
      </div>
      {lift?.by === 'keyboard' && <KeyHint name={lift.deal.name} />}

      {asking.record && (
        <MoveDialog
          open={asking.open}
          onClose={() => {
            asking.close()
            // Nothing was said since it was asked, so the card wasn't dropped.
            const { name, stage } = asking.record!.deal
            setSaid((current) => current || cancelled(name, stage))
          }}
          deal={asking.record.deal}
          stage={asking.record.to.stage}
          onMove={async (closeDate) => {
            const { deal, to } = asking.record!
            await save(deal, to, closeDate)
            sayDropped(deal, to)
          }}
        />
      )}
      <DealForm open={adding.open} onClose={adding.close} stage={adding.record} />
    </>
  )
}

const silent = () => undefined
/** dnd-kit only gives the instructions. The board says the rest, and keeps the focus on the card, itself. */
const ACCESSIBILITY = {
  announcements: { onDragStart: silent, onDragOver: silent, onDragEnd: silent, onDragCancel: silent },
  screenReaderInstructions: { draggable: INSTRUCTIONS },
  restoreFocus: false,
}

function liftTo(lift: Lift, to: Place): Lift {
  return samePlace(lift.to, to) ? lift : { ...lift, to, moved: true }
}

function sayLifted({ deal, to, moved, others }: Lift): string {
  return (moved ? movedOver : pickedUp)(deal.name, to, others[to.stage] + 1)
}

/**
 * The place under the pointer: the column it's over, below every card whose middle is higher than the
 * middle of the card in hand. Between two columns there is none, and the card keeps the last one.
 *
 * The card's own outline doesn't count. The cards it pushes aside move further from the pointer, so
 * while it's held still the answer stays the same, and the cards don't jump back and forth.
 */
const placeUnderPointer: CollisionDetection = ({
  active,
  collisionRect,
  droppableContainers,
  droppableRects,
  pointerCoordinates: pointer,
}) => {
  if (!pointer) return [] // The keyboard has no need of it.
  const column = droppableContainers.find(({ id }) => {
    const rect = STAGES.some((stage) => stage.id === id) && droppableRects.get(id)
    return rect && rect.left <= pointer.x && pointer.x <= rect.right
  })
  if (!column) return []
  const middleOf = ({ top, height }: { top: number; height: number }) => top + height / 2
  const above = droppableContainers.filter(({ id, data }) => {
    const rect = droppableRects.get(id)
    return id !== active.id && data.current?.stage === column.id && rect && middleOf(rect) < middleOf(collisionRect)
  })
  return [{ id: column.id, data: { droppableContainer: column, index: above.length } }]
}

function placeIn(collisions: Collision[] | null): Place | undefined {
  const column = collisions?.[0]
  return column && { stage: column.id as Stage, index: column.data!.index }
}

/**
 * Puts the focus on the card of the deal the user comes back from (PIPE-5).
 *
 * The board first shows the deals as they were. If the deal was moved on its page, its card changes
 * column once they load again, as a new element, and the focus it had is lost. So this goes on until then.
 */
function useReturnToCard(deals: Deal[], loading: boolean) {
  const opened = useRef<number | null>(null)

  useLayoutEffect(() => {
    opened.current ??= takeRemembered()
    returnTo(opened.current)
  }, [])

  useLayoutEffect(() => {
    // Not taken from anything the user has gone to since.
    if (document.activeElement === document.body) returnTo(opened.current)
    if (!loading) opened.current = null
  }, [deals, loading])
}

function returnTo(dealId: number | null) {
  if (dealId === null) return
  const card = document.getElementById(cardId(dealId))
  // With its ring, also after the mouse, or nothing would show where the user was.
  card?.focus({ preventScroll: true, focusVisible: true })
  card?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
}

/**
 * Keeps the focus on the card being moved, and in sight with the keyboard (A11Y-3).
 *
 * In another column the card is a new element, so the focus has to follow it there, and back again when
 * the move is cancelled.
 */
function useFollowFocus(lift: Lift | null) {
  const followed = useRef<number | null>(null)
  useLayoutEffect(() => {
    const id = lift?.deal.id ?? followed.current
    followed.current = lift && lift.deal.id
    if (id === null) return
    const card = document.getElementById(cardId(id))
    card?.focus({ preventScroll: true })
    if (lift?.by !== 'pointer') card?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [lift])
}

/**
 * The keys of a move with the keyboard, and a click, which cancels it. Otherwise the keys would go on
 * moving a card the user had left.
 *
 * dnd-kit starts to listen a moment after the card is picked up, and on a busy computer it would lose
 * the keys pressed right away. So the arrows are read here, and a Space or Escape it missed is sent again.
 */
function useMoveKeys(moving: boolean, setLift: Dispatch<SetStateAction<Lift | null>>) {
  useEffect(() => {
    if (!moving) return
    const send = (code: string) => document.dispatchEvent(new KeyboardEvent('keydown', { code, cancelable: true }))
    const cancel = () => send('Escape')

    function read(event: KeyboardEvent) {
      const { code } = event
      if ([...KEYS.end, ...KEYS.cancel].includes(code)) {
        // dnd-kit prevents the default of every key it takes.
        if (!event.defaultPrevented) setTimeout(() => send(code))
      } else if (KEPT_KEYS.includes(code)) {
        setLift((lift) => lift && liftTo(lift, placeAfterKey(code, lift.to, lift.others)))
      } else return
      event.preventDefault()
    }

    window.addEventListener('keydown', read)
    document.addEventListener('pointerdown', cancel, { capture: true })
    return () => {
      window.removeEventListener('keydown', read)
      document.removeEventListener('pointerdown', cancel, { capture: true })
    }
  }, [moving, setLift])
}
