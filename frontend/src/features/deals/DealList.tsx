import { cn } from 'cn'
import { Link } from 'react-router'

import { formatDate, formatMoney } from '@/lib/format'
import { linkClass } from '@/lib/styles'
import { compareLinkedDeals, type Deal } from './deal'
import { LatePill } from './LatePill'
import { StageBadge } from './StageBadge'

/** The deals linked to a contact or an organization, on its page (ORG-3, CON-4). */
export function DealList({ deals }: { deals: Deal[] }) {
  if (deals.length === 0) return <p className="text-muted-ink">No deals yet.</p>
  return (
    <ul className="flex flex-col gap-3.5">
      {deals.toSorted(compareLinkedDeals).map((deal) => (
        <li key={deal.id} className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/deals/${deal.id}`} className={cn(linkClass, 'wrap-anywhere')}>
              {deal.name}
            </Link>
            <p className="num mt-0.5 flex flex-wrap items-center gap-x-3 text-xs/5 text-muted-ink">
              <span>{formatMoney(deal.value_cents)}</span>
              <span className={cn(deal.late && 'font-medium text-raspberry-ink')}>{formatDate(deal.close_date)}</span>
              {deal.late && <LatePill />}
            </p>
          </div>
          <StageBadge stage={deal.stage} />
        </li>
      ))}
    </ul>
  )
}
