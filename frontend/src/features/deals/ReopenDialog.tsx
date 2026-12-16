import { zodResolver } from '@hookform/resolvers/zod'
import { useForm, useWatch } from 'react-hook-form'
import { z } from 'zod'

import { DateInput } from '@/components/DateInput'
import { Field } from '@/components/Field'
import { FormBody, FormDialog } from '@/components/FormDialog'
import { daysFromToday, formatDate } from '@/lib/format'
import { EXPECTED_CLOSE_DAYS, MOVE_FAILED, stageInfo, type Stage } from './deal'

const schema = z.object({ close_date: z.string().min(1, 'Enter a close date.') })

type Props = {
  open: boolean
  /** Closed without moving the deal, or after it moved. */
  onClose: () => void
  dealName: string
  /** The open stage it's moving to. */
  stage: Stage
  onReopen: (closeDate: string) => Promise<void>
}

/** Asks when a Won or Lost deal is expected to close, before it moves back to an open stage (DEAL-7). */
export function ReopenDialog({ open, onClose, dealName, stage, onReopen }: Props) {
  return (
    <FormDialog open={open} onClose={onClose} title={`Reopen ${dealName}`} description="When do you expect it to close?">
      <Fields stage={stage} onClose={onClose} onReopen={onReopen} />
    </FormDialog>
  )
}

function Fields({ stage, onClose, onReopen }: Pick<Props, 'stage' | 'onClose' | 'onReopen'>) {
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: { close_date: daysFromToday(EXPECTED_CLOSE_DAYS) },
  })
  const closeDate = useWatch({ control: form.control, name: 'close_date' })

  return (
    <FormBody
      form={form}
      saveLabel={`Move to ${stageInfo(stage).label}`}
      failedMessage={MOVE_FAILED}
      onCancel={onClose}
      onSave={async ({ close_date }) => {
        await onReopen(close_date)
        onClose()
      }}
    >
      <Field
        label="Close date"
        required
        error={form.formState.errors.close_date?.message}
        hint={closeDate ? formatDate(closeDate) : undefined}
      >
        {(control) => <DateInput {...control} {...form.register('close_date')} />}
      </Field>
    </FormBody>
  )
}
