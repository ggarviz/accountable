import { toast } from 'sonner'

import { FormBody, FormDialog } from '@/components/FormDialog'
import { dateTimeToEdit, parseDateTime } from '@/lib/format'
import { changedFields } from '@/lib/forms'
import type { Activity } from './activity'
import { ActivityFields, useActivityForm } from './ActivityFields'
import { useSaveActivity } from './queries'

type Props = { open: boolean; onClose: () => void; activity: Activity }

/** Edits an activity (ACT-2). */
export function ActivityDialog({ open, onClose, activity }: Props) {
  return (
    <FormDialog open={open} onClose={onClose} title="Edit activity">
      <Fields activity={activity} onClose={onClose} />
    </FormDialog>
  )
}

function Fields({ activity, onClose }: Omit<Props, 'open'>) {
  const save = useSaveActivity(activity.id)
  const form = useActivityForm(activity)

  return (
    <FormBody
      form={form}
      onCancel={onClose}
      onSave={async ({ occurred_at, ...values }) => {
        await save.mutateAsync({
          ...changedFields(activity, values),
          // The box only holds minutes, so a time left alone keeps its seconds, and its place in the timeline.
          ...(occurred_at !== dateTimeToEdit(activity.occurred_at) && { occurred_at: parseDateTime(occurred_at) }),
          // With no date there's nothing to be done. A date given later starts a new follow-up, not a done one.
          ...(values.follow_up_date === null && activity.follow_up_done && { follow_up_done: false }),
        })
        toast.success('Activity saved.')
        onClose()
      }}
    >
      <ActivityFields form={form} />
    </FormBody>
  )
}
