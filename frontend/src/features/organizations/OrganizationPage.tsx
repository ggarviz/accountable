import { useNavigate } from 'react-router'

import { Detail, DetailList } from '@/components/DetailList'
import { NoRecord, RecordPage, RecordSection } from '@/components/RecordPage'
import { Timeline } from '@/features/activities/Timeline'
import { ContactList } from '@/features/contacts/ContactList'
import { DealList } from '@/features/deals/DealList'
import { NotFoundError } from '@/lib/api'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { useRecordId } from '@/lib/useRecordId'
import { DeleteOrganizationDialog } from './DeleteOrganizationDialog'
import { OrganizationForm } from './OrganizationForm'
import { useOrganization } from './queries'
import { Website } from './Website'

/** One organization: its details, its contacts and deals, and its timeline (ORG-3). */
export function OrganizationPage() {
  const id = useRecordId()
  // Made fresh for each organization, so nothing open on one shows on the next.
  return <Organization key={id} id={id} />
}

function Organization({ id }: { id: number }) {
  const { data: organization, error } = useOrganization(id)
  const editing = useRecordDialog()
  const deleting = useRecordDialog()
  const navigate = useNavigate()

  if (!organization || error instanceof NotFoundError) {
    return <NoRecord noun="organization" table="/organizations" error={error} />
  }
  return (
    <>
      <RecordPage
        title={organization.name}
        onEdit={() => editing.show()}
        onDelete={() => deleting.show()}
        details={
          <>
            <RecordSection title="Details">
              <DetailList>
                <Detail label="Website">{organization.website && <Website href={organization.website} />}</Detail>
                <Detail label="Industry">{organization.industry}</Detail>
                <Detail label="Notes" className="whitespace-pre-line">
                  {organization.notes}
                </Detail>
              </DetailList>
            </RecordSection>
            <RecordSection title="Contacts" count={organization.contacts.length}>
              <ContactList contacts={organization.contacts} />
            </RecordSection>
            <RecordSection title="Deals" count={organization.deals.length}>
              <DealList deals={organization.deals} />
            </RecordSection>
          </>
        }
      >
        <Timeline record={{ type: 'organization', id }} />
      </RecordPage>
      <OrganizationForm open={editing.open} onClose={editing.close} organization={organization} />
      <DeleteOrganizationDialog
        open={deleting.open}
        onClose={deleting.close}
        organization={organization}
        onDeleted={() => navigate('/organizations', { replace: true })}
      />
    </>
  )
}
