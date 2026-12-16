import { Link, useNavigate } from 'react-router'

import { Detail, DetailList } from '@/components/DetailList'
import { NoRecord, RecordPage, RecordSection } from '@/components/RecordPage'
import { ActivityForm } from '@/features/activities/ActivityForm'
import { Timeline } from '@/features/activities/Timeline'
import { DealList } from '@/features/deals/DealList'
import { NotFoundError } from '@/lib/api'
import { linkClass } from '@/lib/styles'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { useRecordId } from '@/lib/useRecordId'
import { ContactForm } from './ContactForm'
import { DeleteContactDialog } from './DeleteContactDialog'
import { Email } from './Email'
import { useContact } from './queries'
import { StatusBadge } from './StatusBadge'

/** One contact: their details, organization and deals, a form to log an activity, and their timeline (CON-4). */
export function ContactPage() {
  const id = useRecordId()
  // Made fresh for each contact, so nothing typed or open on one shows on the next.
  return <Contact key={id} id={id} />
}

function Contact({ id }: { id: number }) {
  const { data: contact, error } = useContact(id)
  const editing = useRecordDialog()
  const deleting = useRecordDialog()
  const navigate = useNavigate()

  if (!contact || error instanceof NotFoundError) {
    return <NoRecord noun="contact" table="/contacts" error={error} />
  }
  return (
    <>
      <RecordPage
        title={contact.name}
        badge={<StatusBadge status={contact.status} />}
        onEdit={() => editing.show()}
        onDelete={() => deleting.show()}
        details={
          <>
            <RecordSection title="Details">
              <DetailList>
                <Detail label="Organization">
                  {contact.organization_id !== null && (
                    <Link to={`/organizations/${contact.organization_id}`} className={linkClass}>
                      {contact.organization_name}
                    </Link>
                  )}
                </Detail>
                <Detail label="Job title">{contact.job_title}</Detail>
                <Detail label="Email">{contact.email && <Email address={contact.email} />}</Detail>
                <Detail label="Phone" className={contact.phone ? 'num' : undefined}>
                  {contact.phone}
                </Detail>
              </DetailList>
            </RecordSection>
            <RecordSection title="Deals" count={contact.deals.length}>
              <DealList deals={contact.deals} />
            </RecordSection>
          </>
        }
      >
        <ActivityForm record={{ type: 'contact', id }} />
        <Timeline record={{ type: 'contact', id }} />
      </RecordPage>
      <ContactForm open={editing.open} onClose={editing.close} contact={contact} />
      <DeleteContactDialog
        open={deleting.open}
        onClose={deleting.close}
        contact={contact}
        onDeleted={() => navigate('/contacts', { replace: true })}
      />
    </>
  )
}
