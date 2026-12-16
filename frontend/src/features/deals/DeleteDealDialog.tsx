import { toast } from 'sonner'

import { DeleteDialog } from '@/components/DeleteDialog'
import { describeDealDelete, type Deal } from './deal'
import { useDeleteDeal } from './queries'

type Props = {
  open: boolean
  onClose: () => void
  deal: Pick<Deal, 'id' | 'name'>
  /** From the deal's own page, where to go next (DEL-5). */
  onDeleted?: () => void
}

/** Asks, then deletes the deal (DEL-1, DEL-4). */
export function DeleteDealDialog({ open, onClose, deal, onDeleted }: Props) {
  const { mutateAsync: deleteDeal } = useDeleteDeal()
  return (
    <DeleteDialog
      open={open}
      onClose={onClose}
      title={`Delete ${deal.name}?`}
      impactPath={`/deals/${deal.id}/delete-impact`}
      describe={describeDealDelete}
      confirmLabel="Delete deal"
      onConfirm={async () => {
        await deleteDeal(deal.id)
        toast.success('Deal deleted.')
        onDeleted?.()
      }}
    />
  )
}
