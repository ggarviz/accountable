import { Skeleton } from '@/components/ui/skeleton'
import type { Deal } from '@/features/deals/deal'
import { formatMoney, formatNumber } from '@/lib/format'
import { usePageTitle } from '@/lib/usePageTitle'
import { openTotals } from './board'

/** The Midnight band: the page's title, and the totals of the deals still open (PIPE-3). */
export function BoardHeader({ deals, failed }: { deals?: Deal[]; failed: boolean }) {
  usePageTitle('Pipeline')
  const totals = deals && openTotals(deals)
  return (
    <header className="flex shrink-0 items-center gap-7 rounded-[18px] bg-ink px-[26px] py-3.5 text-white">
      <h1 className="text-[28px]/9 font-semibold tracking-[-0.015em]">Pipeline</h1>
      {(deals || !failed) && (
        <dl className="flex gap-8">
          <Figure label="Open value" value={totals && formatMoney(totals.value)} />
          <Figure label="Expected revenue" value={totals && formatMoney(totals.expected)} />
          <Figure label="Open deals" value={totals && formatNumber(totals.count)} />
        </dl>
      )}
    </header>
  )
}

function Figure({ label, value }: { label: string; value?: string }) {
  return (
    <div>
      <dt className="text-[12.5px]/5 text-mist">{label}</dt>
      <dd className="num text-[19px]/[26px] font-medium">
        {value ?? <Skeleton className="my-1 h-[18px] w-24 bg-white/15" />}
      </dd>
    </div>
  )
}
