import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'

import { ValidationError } from '@/lib/api'

export type FormSave<Values extends FieldValues, Output> = {
  form: UseFormReturn<Values, unknown, Output>
  /** Saves the checked values. When the server refuses one, its problem shows under its field. */
  onSave: (values: Output) => Promise<void>
  /** The form field for an API field, where their names differ. */
  fieldNames?: Record<string, Path<Values>>
  /** Shown when it can't be saved for any other reason. */
  failedMessage?: string
}

/** What a form does on submit: check the fields, save them, and show what the server refused. */
export function useFormSubmit<Values extends FieldValues, Output>({
  form,
  onSave,
  fieldNames = {},
  failedMessage = "Couldn't save. Try again.",
}: FormSave<Values, Output>) {
  return form.handleSubmit(async (values) => {
    try {
      await onSave(values)
    } catch (error) {
      const known = error instanceof ValidationError ? error.problems : []
      const fields = known.map(({ field, message }) => ({ name: fieldNames[field] ?? (field as Path<Values>), message }))
      const shown = fields.filter(({ name }) => name in form.getValues())
      shown.forEach(({ name, message }, index) => form.setError(name, { message }, { shouldFocus: index === 0 }))
      if (shown.length === 0) form.setError('root', { message: failedMessage })
    }
  })
}
