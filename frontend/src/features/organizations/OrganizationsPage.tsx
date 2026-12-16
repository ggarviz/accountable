import { ExternalLinkIcon, PlusIcon } from 'lucide-react'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { DataTable, tableColumns, type Columns } from '@/components/DataTable'
import { DeleteDialog } from '@/components/DeleteDialog'
import { PageHeader } from '@/components/PageHeader'
import { Button } from '@/components/ui/button'
import { formatMoney } from '@/lib/format'
import { linkClass } from '@/lib/styles'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { describeOrganizationDelete, shortWebsite, type Organization } from './organization'
import { OrganizationForm } from './OrganizationForm'
import { useDeleteOrganization, useOrganizations } from './queries'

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
    cell: ({ row, getValue }) => row.original.website && <Website href={row.original.website}>{getValue()}</Website>,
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

/** Opens in a new tab (ORG-4). */
function Website({ href, children }: { href: string; children?: string }) {
  if (!/^https?:\/\//i.test(href)) return href
  return (
    <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
      {children}
      <ExternalLinkIcon aria-hidden className="ml-1 inline size-3 align-baseline" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}

export function OrganizationsPage() {
  const { data, isError } = useOrganizations()
  const form = useRecordDialog<Organization>()
  const deleting = useRecordDialog<Organization>()
  const { mutateAsync: deleteOrganization } = useDeleteOrganization()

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
        <DeleteDialog
          open={deleting.open}
          onClose={deleting.close}
          title={`Delete ${deleting.record.name}?`}
          impactPath={`/organizations/${deleting.record.id}/delete-impact`}
          describe={describeOrganizationDelete}
          confirmLabel="Delete organization"
          onConfirm={async () => {
            await deleteOrganization(deleting.record!.id)
            toast.success('Organization deleted.')
          }}
        />
      )}
    </>
  )
}
