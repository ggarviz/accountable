import { ArrowRightIcon } from 'lucide-react'

import { activityType, type Entry } from '@/features/activities/activity'
import { EntryTile } from '@/features/activities/EntryTile'
import { RecordLink, RelatedTo } from '@/features/activities/RecordLink'
import { StageBadge } from '@/features/deals/StageBadge'
import { formatDateTime } from '@/lib/format'
import { NothingLogged } from './NothingLogged'
import { Panel } from './Panel'

/** The latest activities and stage changes across all records, newest first (DASH-8). */
export function RecentActivity({ entries }: { entries: Entry[] }) {
  return (
    <Panel title="Recent activity" className="col-span-7">
      {entries.length === 0 && <NothingLogged>No activity yet.</NothingLogged>}
      <ol className="-mb-3">
        {entries.map((entry) => (
          <li key={`${entry.kind}-${entry.id}`} className="flex gap-3 py-3">
            <EntryTile entry={entry} />
            <div className="min-w-0 flex-1">
              {entry.kind === 'activity' ? (
                <>
                  <p className="font-medium">{activityType(entry.type).label}</p>
                  <p className="line-clamp-2 wrap-anywhere text-muted-ink">{entry.description}</p>
                  <p className="text-[12.5px]/5 text-muted-ink">
                    <RelatedTo {...entry.related} className="font-normal" />
                  </p>
                </>
              ) : (
                <>
                  <p className="flex flex-wrap items-center gap-1.5">
                    <StageBadge stage={entry.from_stage} />
                    <ArrowRightIcon role="img" aria-label="to" className="size-3.5" />
                    <StageBadge stage={entry.to_stage} />
                  </p>
                  <RecordLink {...entry.related} className="text-[12.5px]/5 font-normal" />
                </>
              )}
            </div>
            <time dateTime={entry.at} className="shrink-0 text-[12.5px]/5 text-muted-ink">
              {formatDateTime(entry.at)}
            </time>
          </li>
        ))}
      </ol>
    </Panel>
  )
}
