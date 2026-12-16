import { cn } from 'cn'
import { Link } from 'react-router'
import { toast } from 'sonner'

import { DataTable, tableColumns, type Columns, type TableFilter } from '@/components/DataTable'
import { DeleteDialog } from '@/components/DeleteDialog'
import { PageHeader } from '@/components/PageHeader'
import { formatDate, formatMoney, formatPercent } from '@/lib/format'
import { linkClass } from '@/lib/styles'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { describeDealDelete, isOpen, STAGES, type Deal } from './deal'
import { DealForm } from './DealForm'
import { LatePill } from './LatePill'
import { NewDealButton } from './NewDealButton'
import { useDeals, useDeleteDeal } from './queries'
import { StageBadge } from './StageBadge'

const column = tableColumns<Deal>()

const COLUMNS: Columns<Deal> = [
  column.accessor('name', {
    header: 'Name',
    sortFn: 'text',
    enableGlobalFilter: true,
    cell: ({ row }) => (
      <Link to={`/deals/${row.original.id}`} className={linkClass}>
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
  column.accessor((row) => row.main_contact_name ?? undefined, {
    id: 'main_contact',
    header: 'Main contact',
    sortFn: 'text',
    enableGlobalFilter: true,
  }),
  column.accessor((row) => STAGES.findIndex(({ id }) => id === row.stage), {
    id: 'stage',
    header: 'Stage',
    sortFn: 'basic',
    cell: ({ row }) => <StageBadge stage={row.original.stage} />,
  }),
  column.accessor('value_cents', {
    id: 'value',
    header: 'Value',
    sortFn: 'basic',
    cell: ({ getValue }) => formatMoney(getValue()),
    meta: { align: 'right', className: 'num text-[13px]' },
  }),
  column.accessor('probability', {
    header: 'Probability',
    sortFn: 'basic',
    cell: ({ getValue }) => formatPercent(getValue()),
    meta: { align: 'right', className: 'num text-[13px]' },
  }),
  column.accessor('expected_cents', {
    id: 'expected',
    header: 'Expected revenue',
    sortFn: 'basic',
    cell: ({ getValue }) => formatMoney(getValue()),
    meta: { align: 'right', className: 'num text-[13px]' },
  }),
  column.accessor('close_date', {
    header: 'Close date',
    sortFn: 'basic',
    cell: ({ row: { original: deal } }) => (
      <span className="flex flex-wrap items-center gap-x-2">
        <span className={cn('whitespace-nowrap', deal.late && 'font-medium text-raspberry-ink')}>
          {formatDate(deal.close_date)}
        </span>
        {deal.late && <LatePill />}
      </span>
    ),
    meta: { className: 'num text-[13px]' },
  }),
]

const stageOption = ({ id, label }: (typeof STAGES)[number]) => ({
  value: id,
  label,
  matches: (deal: Deal) => deal.stage === id,
})

/** All, Open, Won, Lost, then the open stages (DEAL-3). */
const FILTER: TableFilter<Deal> = {
  label: 'Filter deals by stage',
  defaultValue: 'open',
  options: [
    { value: 'all', label: 'All', matches: () => true },
    { value: 'open', label: 'Open', matches: (deal) => isOpen(deal.stage) },
    ...STAGES.filter(({ open }) => !open).map(stageOption),
    ...STAGES.filter(({ open }) => open).map(stageOption),
  ],
}

/** The top bar's New deal button is this page's too, so the page has none of its own. */
export function DealsPage() {
  const { data, isError } = useDeals()
  const form = useRecordDialog<Deal>()
  const deleting = useRecordDialog<Deal>()
  const { mutateAsync: deleteDeal } = useDeleteDeal()

  return (
    <>
      <PageHeader title="Deals" />
      <DataTable
        noun={{ one: 'deal', many: 'deals' }}
        rows={data}
        failed={isError}
        columns={COLUMNS}
        defaultSort={{ id: 'close_date', desc: false }}
        filter={FILTER}
        nameOf={(deal) => deal.name}
        onEdit={form.show}
        onDelete={deleting.show}
        newButton={<NewDealButton />}
      />
      <DealForm open={form.open} onClose={form.close} deal={form.record} />
      {deleting.record && (
        <DeleteDialog
          open={deleting.open}
          onClose={deleting.close}
          title={`Delete ${deleting.record.name}?`}
          impactPath={`/deals/${deleting.record.id}/delete-impact`}
          describe={describeDealDelete}
          confirmLabel="Delete deal"
          onConfirm={async () => {
            await deleteDeal(deleting.record!.id)
            toast.success('Deal deleted.')
          }}
        />
      )}
    </>
  )
}
