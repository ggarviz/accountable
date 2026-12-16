import { PlusIcon } from 'lucide-react'
import { Link } from 'react-router'

import { DataTable, tableColumns, type Columns } from '@/components/DataTable'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { formatMoney } from '@/lib/format'
import { linkClass } from '@/lib/styles'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { DeleteOrganizationDialog } from './DeleteOrganizationDialog'
import { shortWebsite, type Organization } from './organization'
import { OrganizationForm } from './OrganizationForm'
import { useOrganizations } from './queries'
import { Website } from './Website'

const column = tableColumns<Organization>()

const COLUMNS: Columns<Organization> = [
  column.accessor('name', {
    header: 'Name',
    sortFn: 'text',
    enableGlobalFilter: true,
    cell: ({ row }) => (
      <Link to={`/organizations/${row.original.id}`} className={linkClass}>
        {row.original.name}
      </Link>
    ),
  }),
  column.accessor((row) => row.industry ?? undefined, {
    id: 'industry',
    header: 'Industry',
    sortFn: 'text',
    enableGlobalFilter: true,
  }),
  column.accessor((row) => (row.website === null ? undefined : shortWebsite(row.website)), {
    id: 'website',
    header: 'Website',
    sortFn: 'text',
    enableGlobalFilter: true,
    cell: ({ row }) => row.original.website && <Website href={row.original.website} />,
  }),
  column.accessor('contact_count', {
    header: 'Contacts',
    sortFn: 'basic',
    meta: { align: 'right', className: 'num text-[13px]' },
  }),
  column.accessor('open_deal_count', {
    header: 'Open deals',
    sortFn: 'basic',
    meta: { align: 'right', className: 'num text-[13px]' },
  }),
  column.accessor('open_value_cents', {
    header: 'Open value',
    sortFn: 'basic',
    cell: ({ getValue }) => formatMoney(getValue()),
    meta: { align: 'right', className: 'num text-[13px]' },
  }),
]

export function OrganizationsPage() {
  const { data, isError } = useOrganizations()
  const form = useRecordDialog<Organization>()
  const deleting = useRecordDialog<Organization>()

  const newButton = (
    <Button variant="secondary" onClick={() => form.show()}>
      <PlusIcon />
      New organization
    </Button>
  )
  return (
    <>
      <PageHeader title="Organizations" actions={newButton} />
      <DataTable
        noun={{ one: 'organization', many: 'organizations' }}
        rows={data}
        failed={isError}
        columns={COLUMNS}
        defaultSort={{ id: 'name', desc: false }}
        nameOf={(organization) => organization.name}
        onEdit={form.show}
        onDelete={deleting.show}
        newButton={newButton}
      />
      <OrganizationForm open={form.open} onClose={form.close} organization={form.record} />
      {deleting.record && (
        <DeleteOrganizationDialog open={deleting.open} onClose={deleting.close} organization={deleting.record} />
      )}
    </>
  )
}
