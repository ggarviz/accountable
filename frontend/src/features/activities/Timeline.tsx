import { toast } from 'sonner'

import { DeleteDialog } from '@/components/DeleteDialog'
import { EmptyState } from '@/components/EmptyState'
import { RecordSection } from '@/components/RecordPage'
import { Skeleton } from '@/components/ui/skeleton'
import type { RecordRef } from '@/lib/queryKeys'
import { useRecordDialog } from '@/lib/useRecordDialog'
import { activityType, describeActivityDelete, type Activity } from './activity'
import { ActivityDialog } from './ActivityDialog'
import { useDeleteActivity, useTimeline } from './queries'
import { TimelineEntry } from './TimelineEntry'

/** Everything that happened with a record, newest first (ACT-5), and the dialogs to edit and delete an activity. */
export function Timeline({ record }: { record: RecordRef }) {
  const { data: entries, isError } = useTimeline(record)
  const editing = useRecordDialog<Activity>()
  const deleting = useRecordDialog<Activity>()
  const { mutateAsync: deleteActivity } = useDeleteActivity()

  return (
    <RecordSection title="Timeline">
      {entries ? (
        entries.length === 0 && <EmptyState>No activity yet.</EmptyState>
      ) : isError ? (
        <EmptyState>Couldn't load the timeline.</EmptyState>
      ) : (
        <LoadingEntries />
      )}
      {entries && entries.length > 0 && (
        <ol>
          {entries.map((entry) => (
            <TimelineEntry
              key={`${entry.kind}-${entry.id}`}
              entry={entry}
              // Named only when it's another record's (ACT-5).
              showRelated={entry.related.type !== record.type || entry.related.id !== record.id}
              onEdit={editing.show}
              onDelete={deleting.show}
            />
          ))}
        </ol>
      )}
      {editing.record && <ActivityDialog open={editing.open} onClose={editing.close} activity={editing.record} />}
      {deleting.record && (
        <DeleteDialog
          open={deleting.open}
          onClose={deleting.close}
          title={describeActivityDelete(deleting.record.type).title}
          describe={() => describeActivityDelete(deleting.record!.type).text}
          confirmLabel={`Delete ${activityType(deleting.record.type).label.toLowerCase()}`}
          onConfirm={async () => {
            await deleteActivity(deleting.record!.id)
            toast.success('Activity deleted.')
          }}
        />
      )}
    </RecordSection>
  )
}

function LoadingEntries() {
  return Array.from({ length: 3 }, (_, index) => (
    <div key={index} className="flex gap-4 pb-6">
      <Skeleton className="size-9" />
      <Skeleton className="h-12 flex-1" />
    </div>
  ))
}
