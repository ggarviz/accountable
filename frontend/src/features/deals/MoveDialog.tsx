import { CloseDealDialog } from './CloseDealDialog'
import { isOpen, type Deal, type Stage } from './deal'
import { ReopenDialog } from './ReopenDialog'

type Props = {
  open: boolean
  /** Closed without moving the deal, or after it moved. */
  onClose: () => void
  deal: Deal
  /** The stage it's moving to. */
  stage: Stage
  /** Moves it, with a new close date when it reopens. When this fails, the dialog stays open and says so. */
  onMove: (closeDate?: string) => Promise<void>
}

/** The question before a move that `asksFirst`, on the stage bar and on the board (DEAL-7, DEAL-8). */
export function MoveDialog({ open, onClose, deal, stage, onMove }: Props) {
  return isOpen(stage) ? (
    <ReopenDialog open={open} onClose={onClose} dealName={deal.name} stage={stage} onReopen={onMove} />
  ) : (
    <CloseDealDialog open={open} onClose={onClose} deal={deal} stage={stage} onConfirm={() => onMove()} />
  )
}
