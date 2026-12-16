import { toast } from 'sonner'

import { DeleteDialog } from '@/components/DeleteDialog'
import { describeContactDelete, type Contact, type ContactDeleteImpact } from './contact'
import { useDeleteContact } from './queries'

type Props = {
  open: boolean
  onClose: () => void
  contact: Pick<Contact, 'id' | 'name'>
  /** From the contact's own page, where to go next (DEL-5). */
  onDeleted?: () => void
}

/** Asks, then deletes the contact (DEL-1, DEL-3). */
export function DeleteContactDialog({ open, onClose, contact, onDeleted }: Props) {
  const { mutateAsync: deleteContact } = useDeleteContact()
  return (
    <DeleteDialog
      open={open}
      onClose={onClose}
      title={`Delete ${contact.name}?`}
      impactPath={`/contacts/${contact.id}/delete-impact`}
      describe={(impact: ContactDeleteImpact) => describeContactDelete(contact.name, impact)}
      confirmLabel="Delete contact"
      onConfirm={async () => {
        await deleteContact(contact.id)
        toast.success('Contact deleted.')
        onDeleted?.()
      }}
    />
  )
}
