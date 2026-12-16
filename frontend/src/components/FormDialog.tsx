import type { ReactNode } from 'react'
import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'

import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { ValidationError } from '@/lib/api'

type DialogProps = { open: boolean; onClose: () => void; title: string; children: ReactNode }

/** The dialog every form opens in (5.5). Its content is made fresh each time it opens. */
export function FormDialog({ open, onClose, title, children }: DialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent aria-describedby={undefined}>
        <DialogTitle>{title}</DialogTitle>
        {children}
      </DialogContent>
    </Dialog>
  )
}

type BodyProps<Values extends FieldValues, Output> = {
  form: UseFormReturn<Values, unknown, Output>
  /** Saves the checked values. When the server refuses one, its problem shows under its field. */
  onSave: (values: Output) => Promise<void>
  /** The form field for an API field, where their names differ. */
  fieldNames?: Record<string, Path<Values>>
  onCancel: () => void
  children: ReactNode
}

/** The fields, with Cancel and Save under them. */
export function FormBody<Values extends FieldValues, Output>({
  form,
  onSave,
  fieldNames = {},
  onCancel,
  children,
}: BodyProps<Values, Output>) {
  const { isSubmitting, errors } = form.formState

  const submit = form.handleSubmit(async (values) => {
    try {
      await onSave(values)
    } catch (error) {
      const known = error instanceof ValidationError ? error.problems : []
      const fields = known.map(({ field, message }) => ({ name: fieldNames[field] ?? (field as Path<Values>), message }))
      const shown = fields.filter(({ name }) => name in form.getValues())
      shown.forEach(({ name, message }, index) => form.setError(name, { message }, { shouldFocus: index === 0 }))
      if (shown.length === 0) form.setError('root', { message: "Couldn't save. Try again." })
    }
  })

  return (
    <form noValidate onSubmit={submit} className="mt-4 flex min-h-0 flex-col">
      {/* The margin and padding leave room for the focus rings where the fields scroll. */}
      <div className="-mx-6 grid min-h-0 grid-cols-2 gap-x-4 gap-y-4 overflow-y-auto px-6 pt-1 pb-2">{children}</div>
      {errors.root && (
        <p role="alert" className="mt-3 font-medium text-raspberry-ink">
          {errors.root.message}
        </p>
      )}
      <DialogFooter className="mt-5">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          Save
        </Button>
      </DialogFooter>
    </form>
  )
}
