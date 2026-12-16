import { useId, useMemo } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'

import { Field } from '@/components/Field'
import { FormBody, FormDialog } from '@/components/FormDialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { changedFields, textOrNull } from '@/lib/forms'
import type { Organization } from './organization'
import { useOrganizations, useSaveOrganization } from './queries'

const schema = z.object({
  name: z.string().trim().min(1, 'Enter a name.'),
  website: textOrNull,
  industry: textOrNull,
  notes: textOrNull,
})

type Props = { open: boolean; onClose: () => void; organization?: Organization }

/** Adds an organization, or edits the one given (ORG-1). */
export function OrganizationForm({ open, onClose, organization }: Props) {
  return (
    <FormDialog open={open} onClose={onClose} title={organization ? 'Edit organization' : 'New organization'}>
      <Fields organization={organization} onClose={onClose} />
    </FormDialog>
  )
}

function Fields({ organization, onClose }: Omit<Props, 'open'>) {
  const { data: organizations } = useOrganizations()
  const save = useSaveOrganization(organization?.id)
  const form = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      name: organization?.name ?? '',
      website: organization?.website ?? '',
      industry: organization?.industry ?? '',
      notes: organization?.notes ?? '',
    },
  })
  const { errors } = form.formState

  const industriesId = useId()
  const industries = useMemo(
    () => [...new Set(organizations?.flatMap(({ industry }) => industry ?? []))].sort((a, b) => a.localeCompare(b)),
    [organizations],
  )

  return (
    <FormBody
      form={form}
      onCancel={onClose}
      onSave={async (values) => {
        await save.mutateAsync(organization ? changedFields(organization, values) : values)
        toast.success('Organization saved.')
        onClose()
      }}
    >
      <Field label="Name" required error={errors.name?.message} className="col-span-2">
        {(control) => <Input autoComplete="off" {...control} {...form.register('name')} />}
      </Field>
      <Field label="Website" error={errors.website?.message}>
        {(control) => (
          <Input autoComplete="off" inputMode="url" placeholder="example.com" {...control} {...form.register('website')} />
        )}
      </Field>
      <Field label="Industry" error={errors.industry?.message}>
        {(control) => <Input autoComplete="off" list={industriesId} {...control} {...form.register('industry')} />}
      </Field>
      <datalist id={industriesId}>
        {industries.map((industry) => (
          <option key={industry} value={industry} />
        ))}
      </datalist>
      <Field label="Notes" error={errors.notes?.message} className="col-span-2">
        {(control) => <Textarea {...control} {...form.register('notes')} />}
      </Field>
    </FormBody>
  )
}
