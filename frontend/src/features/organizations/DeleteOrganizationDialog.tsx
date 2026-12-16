import { toast } from 'sonner'

import { DeleteDialog } from '@/components/DeleteDialog'
import { describeOrganizationDelete, type Organization } from './organization'
import { useDeleteOrganization } from './queries'

type Props = {
  open: boolean
  onClose: () => void
  organization: Pick<Organization, 'id' | 'name'>
  /** From the organization's own page, where to go next (DEL-5). */
  onDeleted?: () => void
}

/** Asks, then deletes the organization (DEL-1, DEL-2). */
export function DeleteOrganizationDialog({ open, onClose, organization, onDeleted }: Props) {
  const { mutateAsync: deleteOrganization } = useDeleteOrganization()
  return (
    <DeleteDialog
      open={open}
      onClose={onClose}
      title={`Delete ${organization.name}?`}
      impactPath={`/organizations/${organization.id}/delete-impact`}
      describe={describeOrganizationDelete}
      confirmLabel="Delete organization"
      onConfirm={async () => {
        await deleteOrganization(organization.id)
        toast.success('Organization deleted.')
        onDeleted?.()
      }}
    />
  )
}
