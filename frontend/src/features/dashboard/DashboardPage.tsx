import { cn } from 'cn'
import { useSearchParams } from 'react-router'

import { EmptyState } from '@/components/EmptyState'
import { PageHeader } from '@/components/PageHeader'
import { Skeleton } from '@/components/ui/skeleton'
import { formatToday } from '@/lib/format'
import { DateRange } from './DateRange'
import { FollowUps } from './FollowUps'
import { FunnelRibbon } from './FunnelRibbon'
import { Panel } from './Panel'
import { PipelineToday } from './PipelineToday'
import { useDashboard } from './queries'
import { readRange, shortRange, writeRange } from './range'
import { RecentActivity } from './RecentActivity'
import { RevenuePanel } from './RevenuePanel'

/** How the business is doing: the range's results, the open deals today, and what to do next (DASH). */
export function DashboardPage() {
  const [address, setAddress] = useSearchParams()
  const range = readRange(address)
  const { data, isError, isPlaceholderData } = useDashboard(range)
  // The last range's figures stay, faded, while the next ones load.
  const loading = cn('transition-opacity duration-150', isPlaceholderData && 'opacity-60')

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle={formatToday()}
        actions={<DateRange range={range} onChange={(next) => setAddress(writeRange(next), { replace: true })} />}
      />
      {data ? (
        <div className="space-y-5">
          <div className={loading} aria-busy={isPlaceholderData}>
            <RevenuePanel {...data} />
          </div>
          <PipelineToday open={data.open} />
          <div className={loading} aria-busy={isPlaceholderData}>
            <Panel
              title="Funnel"
              note={`Deals created ${shortRange(data.range)}, by the furthest stage they reached`}
            >
              <FunnelRibbon funnel={data.funnel} />
            </Panel>
          </div>
          <div className="grid grid-cols-12 items-start gap-5">
            <FollowUps followUps={data.follow_ups} />
            <RecentActivity entries={data.recent} />
          </div>
        </div>
      ) : isError ? (
        <div className="rounded-panel bg-panel shadow-soft">
          <EmptyState>Couldn't load the dashboard.</EmptyState>
        </div>
      ) : (
        <LoadingDashboard />
      )}
    </>
  )
}

function LoadingDashboard() {
  return (
    <div role="status" aria-label="Loading" className="space-y-5">
      <Skeleton className="h-[488px] rounded-[24px] bg-ink/15" />
      <Skeleton className="h-[244px] rounded-panel bg-panel" />
      <Skeleton className="h-[420px] rounded-panel bg-panel" />
      <div className="grid grid-cols-12 gap-5">
        <Skeleton className="col-span-5 h-96 rounded-panel bg-panel" />
        <Skeleton className="col-span-7 h-96 rounded-panel bg-panel" />
      </div>
    </div>
  )
}
