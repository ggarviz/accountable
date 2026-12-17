import { cn } from 'cn'
import { ArrowLeftIcon } from 'lucide-react'
import { Link, useNavigate } from 'react-router'

import { Detail, DetailList } from '@/components/DetailList'
import { NoRecord, RecordPage, RecordSection } from '@/components/RecordPage'
import { ActivityForm } from '@/features/activities/ActivityForm'
import { Timeline } from '@/features/activities/Timeline'
import { NotFoundError } from '@/lib/api'
import { formatDate, formatMoney, formatPercent } from '@/lib/format'
import { linkClass } from '@/lib/styles'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { useRecordId } from '@/lib/useRecordId'
import { DealForm } from './DealForm'
import { DeleteDealDialog } from './DeleteDealDialog'
import { LatePill } from './LatePill'
import { rememberOpened } from './openedCard'
import { useDeal } from './queries'
import { StageBadge } from './StageBadge'
import { StageBar } from './StageBar'

/** One deal: its stage bar, its details, a form to log an activity, and its timeline (DEAL-5). */
export function DealPage() {
  const id = useRecordId()
  // Made fresh for each deal, so nothing typed or open on one shows on the next.
  return <Deal key={id} id={id} />
}

function Deal({ id }: { id: number }) {
  const { data: deal, error } = useDeal(id)
  const editing = useRecordDialog()
  const deleting = useRecordDialog()
  const navigate = useNavigate()

  if (!deal || error instanceof NotFoundError) {
    return <NoRecord noun="deal" table="/deals" error={error} />
  }
  return (
    <>
      <Link
        to="/pipeline"
        onClick={() => rememberOpened(id)}
        className={cn(linkClass, 'mb-2 inline-flex items-center gap-1.5 text-sm')}
      >
        <ArrowLeftIcon className="size-4" />
        Back to pipeline
      </Link>
      <RecordPage
        title={deal.name}
        badge={<StageBadge stage={deal.stage} />}
        onEdit={() => editing.show()}
        onDelete={() => deleting.show()}
        top={<StageBar deal={deal} />}
        details={
          <RecordSection title="Details">
            <dl className="mb-5 flex flex-wrap gap-x-8 gap-y-3">
              <Figure label="Value" cents={deal.value_cents} />
              <Figure label="Expected revenue" cents={deal.expected_cents} />
            </dl>
            <DetailList>
              <Detail label="Probability" className="num">
                {formatPercent(deal.probability)}
              </Detail>
              <Detail label="Close date" className="num flex flex-wrap items-center gap-x-2">
                <span className={cn(deal.late && 'font-medium text-raspberry-ink')}>{formatDate(deal.close_date)}</span>
                {deal.late && <LatePill />}
              </Detail>
              <Detail label="Organization">
                {deal.organization_id !== null && (
                  <Link to={`/organizations/${deal.organization_id}`} className={linkClass}>
                    {deal.organization_name}
                  </Link>
                )}
              </Detail>
              <Detail label="Main contact">
                {deal.main_contact_id !== null && (
                  <Link to={`/contacts/${deal.main_contact_id}`} className={linkClass}>
                    {deal.main_contact_name}
                  </Link>
                )}
              </Detail>
            </DetailList>
          </RecordSection>
        }
      >
        <ActivityForm record={{ type: 'deal', id }} />
        <Timeline record={{ type: 'deal', id }} />
      </RecordPage>
      <DealForm open={editing.open} onClose={editing.close} deal={deal} />
      <DeleteDealDialog
        open={deleting.open}
        onClose={deleting.close}
        deal={deal}
        onDeleted={() => navigate('/deals', { replace: true })}
      />
    </>
  )
}

function Figure({ label, cents }: { label: string; cents: number }) {
  return (
    <div>
      <dt className="text-xs/5 font-medium text-muted-ink">{label}</dt>
      <dd className="num text-[22px]/8 font-medium tracking-[-0.02em]">{formatMoney(cents)}</dd>
    </div>
  )
}
