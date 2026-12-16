import { toast } from 'sonner'

import { FormError } from '@/components/FormError'
import { RecordSection } from '@/components/RecordPage'
import { Button } from '@/components/ui/button'
import { dateTimeToEdit, parseDateTime } from '@/lib/format'
import { useFormSubmit } from '@/lib/useFormSubmit'
import { activityDefaults, ActivityFields, useActivityForm } from './ActivityFields'
import { useLogActivity } from './queries'

type Props = { record: { type: 'contact' | 'deal'; id: number } }

/** Logs an activity on a contact or a deal, from its page (ACT-1). */
export function ActivityForm({ record }: Props) {
  const log = useLogActivity()
  const form = useActivityForm()
  const { dirtyFields, errors, isSubmitting } = form.formState

  const submit = useFormSubmit({
    form,
    onSave: async ({ occurred_at, ...values }) => {
      await log.mutateAsync({
        ...values,
        ...(record.type === 'contact' ? { contact_id: record.id } : { deal_id: record.id }),
        // Left alone, it happened now, to the second. The box only holds minutes, which would put the
        // activity below something else that happened in the same minute.
        ...(dirtyFields.occurred_at && { occurred_at: parseDateTime(occurred_at) }),
      })
      form.reset(activityDefaults())
      toast.success('Activity logged.')
    },
  })

  /** The page may have been open for hours, so "now" moves on until the user sets a time. */
  function keepNow() {
    const now = dateTimeToEdit()
    if (!dirtyFields.occurred_at && form.getValues('occurred_at') !== now) {
      form.resetField('occurred_at', { defaultValue: now })
    }
  }

  return (
    <RecordSection title="Log an activity">
      <form
        noValidate
        onFocus={keepNow}
        onSubmit={(event) => {
          if (isSubmitting) event.preventDefault()
          else void submit(event)
        }}
      >
        <div className="grid grid-cols-[1fr_1fr_auto] items-start gap-4">
          <ActivityFields form={form} />
          {/* Level with the boxes beside it, which have a label above them. */}
          <Button type="submit" variant="secondary" className="mt-[22px]" aria-disabled={isSubmitting}>
            Log activity
          </Button>
        </div>
        <FormError>{errors.root?.message}</FormError>
      </form>
    </RecordSection>
  )
}
