import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch, type UseFormReturn } from 'react-hook-form'
import { z } from 'zod'

import { DateInput } from '@/components/DateInput'
import { Field } from '@/components/Field'
import { FilterChips } from '@/components/FilterChips'
import { Textarea } from '@/components/ui/textarea'
import { dateTimeToEdit, formatDate, formatDateTime } from '@/lib/format'
import { ACTIVITY_TYPES, type Activity, type ActivityType } from './activity'

const schema = z.object({
  type: z.enum(['note', 'call', 'email']),
  description: z.string().trim().min(1, 'Enter a description.'),
  /** As the browser's box holds it, in the computer's time zone: "2026-12-15T14:30". */
  occurred_at: z.string().min(1, 'Enter a date and time.'),
  follow_up_date: z.string().transform((text) => text || null),
})

type ActivityFormValues = UseFormReturn<z.input<typeof schema>, unknown, z.output<typeof schema>>

/** What the fields start with: the activity's own values, or a note happening now (ACT-1). */
export function activityDefaults(activity?: Activity): z.input<typeof schema> {
  return {
    type: activity?.type ?? 'note',
    description: activity?.description ?? '',
    occurred_at: dateTimeToEdit(activity?.occurred_at),
    follow_up_date: activity?.follow_up_date ?? '',
  }
}

export function useActivityForm(activity?: Activity): ActivityFormValues {
  return useForm({ resolver: zodResolver(schema), defaultValues: activityDefaults(activity) })
}

const TYPE_CHIPS = ACTIVITY_TYPES.map(({ id, label }) => ({ value: id, label }))

/** The fields to log an activity and to edit one (ACT-1, ACT-2), for the grid of the form they're in. */
export function ActivityFields({ form }: { form: ActivityFormValues }) {
  const { errors } = form.formState
  const [occurredAt, followUpDate] = useWatch({ control: form.control, name: ['occurred_at', 'follow_up_date'] })

  return (
    <>
      <Controller
        control={form.control}
        name="type"
        render={({ field }) => (
          <div className="col-span-full">
            <FilterChips
              label="Type"
              chips={TYPE_CHIPS}
              value={field.value}
              onChange={(type) => field.onChange(type as ActivityType)}
            />
          </div>
        )}
      />
      <Field label="Description" required error={errors.description?.message} className="col-span-full">
        {(control) => <Textarea {...control} {...form.register('description')} />}
      </Field>
      <Field
        label="When"
        required
        error={errors.occurred_at?.message}
        hint={occurredAt ? formatDateTime(occurredAt) : undefined}
      >
        {(control) => <DateInput withTime {...control} {...form.register('occurred_at')} />}
      </Field>
      <Field
        label="Follow-up date"
        error={errors.follow_up_date?.message}
        hint={followUpDate ? formatDate(followUpDate) : undefined}
      >
        {(control) => <DateInput {...control} {...form.register('follow_up_date')} />}
      </Field>
    </>
  )
}
