import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm, useWatch } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { EntityCombobox } from '@/components/EntityCombobox'
import { Field } from '@/components/Field'
import { FormBody, FormDialog } from '@/components/FormDialog'
import { MoneyInput } from '@/components/MoneyInput'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useContactOptions } from '@/features/contacts/queries'
import { useOrganizationOptions } from '@/features/organizations/queries'
import { daysFromToday, formatDate, moneyToEdit, parseMoney } from '@/lib/format'
import { changedFields } from '@/lib/forms'
import {
  closeDateAfterStage,
  EXPECTED_CLOSE_DAYS,
  stageInfo,
  STAGES,
  type Deal,
  type DealFields,
  type Stage,
} from './deal'
import { useSaveDeal } from './queries'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  organization_id: z.number().nullable(),
  main_contact_id: z.number().nullable(),
  stage: z.enum(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost']),
  value: z.string().transform((text, context) => {
    const cents = parseMoney(text)
    if (cents !== null) return cents
    context.addIssue({ code: 'custom', message: 'Enter an amount of zero or more.' })
    return z.NEVER
  }),
  probability: z
    .string()
    .trim()
    .regex(/^(100|\d{1,2})%?$/, 'Enter a whole number from 0 to 100.')
    .transform((text) => Number.parseInt(text, 10)),
  close_date: z.string().min(1, 'Enter a close date.'),
})

type Props = {
  open: boolean
  onClose: () => void
  deal?: Deal
  /** The stage a new deal starts at. */
  stage?: Stage
}

/** Adds a deal, or edits the one given (DEAL-1, DEAL-6, DEAL-7). */
export function DealForm({ open, onClose, deal, stage }: Props) {
  return (
    <FormDialog open={open} onClose={onClose} title={deal ? 'Edit deal' : 'New deal'}>
      <Fields deal={deal} stage={stage} onClose={onClose} />
    </FormDialog>
  )
}

function Fields({ deal, stage = 'new', onClose }: Omit<Props, 'open'>) {
  const organizations = useOrganizationOptions()
  const contacts = useContactOptions()
  const save = useSaveDeal(deal?.id)
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: deal?.name ?? '',
      organization_id: deal?.organization_id ?? null,
      main_contact_id: deal?.main_contact_id ?? null,
      stage: deal?.stage ?? stage,
      value: deal ? moneyToEdit(deal.value_cents) : '',
      probability: String(deal?.probability ?? stageInfo(stage).probability),
      close_date: deal?.close_date ?? closeDateAfterStage('won', stage, daysFromToday(EXPECTED_CLOSE_DAYS)),
    },
  })
  const { errors } = form.formState
  const closeDate = useWatch({ control: form.control, name: 'close_date' })

  function changeStage(next: Stage) {
    const { stage: current, close_date } = form.getValues()
    form.setValue('stage', next)
    form.setValue('probability', String(stageInfo(next).probability), { shouldValidate: form.formState.isSubmitted })
    form.setValue('close_date', closeDateAfterStage(current, next, close_date, deal), {
      shouldValidate: form.formState.isSubmitted,
    })
  }

  return (
    <FormBody
      form={form}
      fieldNames={{ value_cents: 'value' }}
      onCancel={onClose}
      onSave={async ({ value, ...values }) => {
        const fields: DealFields = { ...values, value_cents: value }
        await save.mutateAsync(deal ? dealChanges(deal, fields) : fields)
        toast.success('Deal saved.')
        onClose()
      }}
    >
      <Field label="Name" required error={errors.name?.message} className="col-span-2">
        {(control) => <Input autoComplete="off" {...control} {...form.register('name')} />}
      </Field>
      <Controller
        control={form.control}
        name="organization_id"
        render={({ field }) => (
          <Field label="Organization" error={errors.organization_id?.message}>
            {(control) => (
              <EntityCombobox
                value={field.value}
                onChange={field.onChange}
                options={organizations}
                noneLabel="No organization"
                searchLabel="Search organizations"
                {...control}
              />
            )}
          </Field>
        )}
      />
      <Controller
        control={form.control}
        name="main_contact_id"
        render={({ field }) => (
          <Field label="Main contact" error={errors.main_contact_id?.message}>
            {(control) => (
              <EntityCombobox
                value={field.value}
                onChange={field.onChange}
                options={contacts}
                noneLabel="No main contact"
                searchLabel="Search contacts"
                {...control}
              />
            )}
          </Field>
        )}
      />
      <Controller
        control={form.control}
        name="stage"
        render={({ field }) => (
          <Field label="Stage" error={errors.stage?.message}>
            {(control) => (
              <Select value={field.value} onValueChange={(next: Stage) => changeStage(next)}>
                <SelectTrigger {...control}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STAGES.map(({ id, label, color }) => (
                    <SelectItem key={id} value={id}>
                      <span className="flex items-center gap-2">
                        <span aria-hidden className="size-2 rounded-full" style={{ backgroundColor: color }} />
                        {label}
                      </span>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        )}
      />
      <Field label="Probability of close (%)" required error={errors.probability?.message}>
        {(control) => (
          <Input inputMode="numeric" autoComplete="off" className="num" {...control} {...form.register('probability')} />
        )}
      </Field>
      <Field label="Value" required error={errors.value?.message}>
        {(control) => <MoneyInput {...control} {...form.register('value')} />}
      </Field>
      {/* The browser shows the date its own way, such as 15/01/2027. The hint says it the app's way. */}
      <Field
        label="Close date"
        required
        error={errors.close_date?.message}
        hint={closeDate ? formatDate(closeDate) : undefined}
      >
        {(control) => <Input type="date" className="num" {...control} {...form.register('close_date')} />}
      </Field>
    </FormBody>
  )
}

/**
 * The fields to save of an edited deal: those that changed.
 *
 * A change of stage sends its probability and close date too, even when they are back to what they
 * were. Left out, the backend would give the deal the new stage's usual ones, not those in the form.
 */
function dealChanges(deal: Deal, fields: DealFields): Partial<DealFields> {
  const changes = changedFields<DealFields>(deal, fields)
  if (changes.stage === undefined) return changes
  return { ...changes, probability: fields.probability, close_date: fields.close_date }
}
