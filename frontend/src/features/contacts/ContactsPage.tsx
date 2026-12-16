import { PlusIcon } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { DataTable, tableColumns, type Columns, type TableFilter } from '@/components/DataTable'
import { DeleteDialog } from '@/components/DeleteDialog'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { linkClass } from '@/lib/styles'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { compareNames, describeContactDelete, STATUSES, type Contact, type ContactDeleteImpact } from './contact'
import { ContactForm } from './ContactForm'
import { useContacts, useDeleteContact } from './queries'
import { StatusBadge } from './StatusBadge'

const column = tableColumns<Contact>()

const COLUMNS: Columns<Contact> = [
  column.accessor('name', {
    header: 'Name',
    sortFn: (a, b) => compareNames(a.original, b.original),
    enableGlobalFilter: true,
    cell: ({ row }) => (
      <Link to={`/contacts/${row.original.id}`} className={linkClass}>
        {row.original.name}
      </Link>
    ),
  }),
  column.accessor((row) => row.organization_name ?? undefined, {
    id: 'organization',
    header: 'Organization',
    sortFn: 'text',
    enableGlobalFilter: true,
  }),
  column.accessor((row) => row.job_title ?? undefined, {
    id: 'job_title',
    header: 'Job title',
    sortFn: 'text',
    enableGlobalFilter: true,
  }),
  column.accessor((row) => row.email ?? undefined, {
    id: 'email',
    header: 'Email',
    sortFn: 'text',
    enableGlobalFilter: true,
    cell: ({ row: { original: contact } }) => contact.email && <Email address={contact.email} />,
  }),
  column.accessor((row) => row.phone ?? undefined, {
    id: 'phone',
    header: 'Phone',
    sortFn: 'text',
    enableGlobalFilter: true,
    meta: { className: 'num text-[13px] whitespace-nowrap' },
  }),
  column.accessor((row) => STATUSES.findIndex(({ id }) => id === row.status), {
    id: 'status',
    header: 'Status',
    sortFn: 'basic',
    cell: ({ row }) => <StatusBadge status={row.original.status} />,
  }),
]

/** In a narrow column it breaks before the @, not in the middle of a word. */
function Email({ address }: { address: string }) {
  const at = address.indexOf('@')
  return (
    <>
      {address.slice(0, at)}
      <wbr />
      {address.slice(at)}
    </>
  )
}

const FILTER: TableFilter<Contact> = {
  label: 'Filter contacts by status',
  defaultValue: 'all',
  options: [
    { value: 'all', label: 'All', matches: () => true },
    ...STATUSES.map(({ id, label }) => ({
      value: id,
      label,
      matches: (contact: Contact) => contact.status === id,
    })),
  ],
}

export function ContactsPage() {
  const { data, isError } = useContacts()
  const form = useRecordDialog<Contact>()
  const deleting = useRecordDialog<Contact>()
  const { mutateAsync: deleteContact } = useDeleteContact()

  const newButton = (
    <Button variant="secondary" onClick={() => form.show()}>
      <PlusIcon />
      New contact
    </Button>
  )
  return (
    <>
      <PageHeader title="Contacts" actions={newButton} />
      <DataTable
        noun={{ one: 'contact', many: 'contacts' }}
        rows={data}
        failed={isError}
        columns={COLUMNS}
        defaultSort={{ id: 'name', desc: false }}
        filter={FILTER}
        nameOf={(contact) => contact.name}
        onEdit={form.show}
        onDelete={deleting.show}
        newButton={newButton}
      />
      <ContactForm open={form.open} onClose={form.close} contact={form.record} />
      {deleting.record && (
        <DeleteDialog
          open={deleting.open}
          onClose={deleting.close}
          title={`Delete ${deleting.record.name}?`}
          impactPath={`/contacts/${deleting.record.id}/delete-impact`}
          describe={(impact: ContactDeleteImpact) => describeContactDelete(deleting.record!.name, impact)}
          confirmLabel="Delete contact"
          onConfirm={async () => {
            await deleteContact(deleting.record!.id)
            toast.success('Contact deleted.')
          }}
        />
      )}
    </>
  )
}
