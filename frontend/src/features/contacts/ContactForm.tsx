import { zodResolver } from '@hookform/resolvers/zod'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { EntityCombobox } from '@/components/EntityCombobox'
import { Field } from '@/components/Field'
import { FormBody, FormDialog } from '@/components/FormDialog'
import { Input } from '@/components/ui/input'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { useOrganizationOptions } from '@/features/organizations/queries'
import { changedFields, textOrNull } from '@/lib/forms'
import { STATUSES, type Contact, type Status } from './contact'
import { useSaveContact } from './queries'

/** The backend's check, so both accept the same addresses (CON-5). */
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

const schema = z.object({
  first_name: z.string().trim().min(1, 'Enter a first name.'),
  last_name: textOrNull,
  email: textOrNull.refine(
    (email) => email === null || EMAIL.test(email),
    'Enter an email address like name@example.com.',
  ),
  phone: textOrNull,
  job_title: textOrNull,
  organization_id: z.number().nullable(),
  status: z.enum(['lead', 'qualified', 'customer']),
})

type Props = { open: boolean; onClose: () => void; contact?: Contact }

/** Adds a contact, or edits the one given (CON-1). */
export function ContactForm({ open, onClose, contact }: Props) {
  return (
    <FormDialog open={open} onClose={onClose} title={contact ? 'Edit contact' : 'New contact'}>
      <Fields contact={contact} onClose={onClose} />
    </FormDialog>
  )
}

function Fields({ contact, onClose }: Omit<Props, 'open'>) {
  const organizations = useOrganizationOptions()
  const save = useSaveContact(contact?.id)
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      first_name: contact?.first_name ?? '',
      last_name: contact?.last_name ?? '',
      email: contact?.email ?? '',
      phone: contact?.phone ?? '',
      job_title: contact?.job_title ?? '',
      organization_id: contact?.organization_id ?? null,
      status: contact?.status ?? ('lead' as Status),
    },
  })
  const { errors } = form.formState

  return (
    <FormBody
      form={form}
      onCancel={onClose}
      onSave={async (values) => {
        await save.mutateAsync(contact ? changedFields(contact, values) : values)
        toast.success('Contact saved.')
        onClose()
      }}
    >
      <Field label="First name" required error={errors.first_name?.message}>
        {(control) => <Input autoComplete="off" {...control} {...form.register('first_name')} />}
      </Field>
      <Field label="Last name" error={errors.last_name?.message}>
        {(control) => <Input autoComplete="off" {...control} {...form.register('last_name')} />}
      </Field>
      <Field label="Email" error={errors.email?.message} className="col-span-2">
        {(control) => <Input type="email" autoComplete="off" {...control} {...form.register('email')} />}
      </Field>
      <Field label="Phone" error={errors.phone?.message}>
        {(control) => <Input type="tel" autoComplete="off" {...control} {...form.register('phone')} />}
      </Field>
      <Field label="Job title" error={errors.job_title?.message}>
        {(control) => <Input autoComplete="off" {...control} {...form.register('job_title')} />}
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
        name="status"
        render={({ field }) => (
          <Field label="Status" error={errors.status?.message}>
            {(control) => (
              <Select value={field.value} onValueChange={field.onChange}>
                <SelectTrigger {...control}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUSES.map(({ id, label }) => (
                    <SelectItem key={id} value={id}>
                      {label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </Field>
        )}
      />
    </FormBody>
  )
}
