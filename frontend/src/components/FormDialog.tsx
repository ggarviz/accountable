import type { ReactNode } from 'react'
import type { FieldValues } from 'react-hook-form'

import { FormError } from '@/components/FormError'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogTitle } from '@/components/ui/dialog'
import { useFormSubmit, type FormSave } from '@/lib/useFormSubmit'

type DialogProps = {
  open: boolean
  onClose: () => void
  title: string
  /** A line under the title. */
  description?: string
  children: ReactNode
}

/** The dialog every form opens in (5.5). Its content is made fresh each time it opens. */
export function FormDialog({ open, onClose, title, description, children }: DialogProps) {
  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent {...(description === undefined && { 'aria-describedby': undefined })}>
        <DialogTitle>{title}</DialogTitle>
        {description !== undefined && <DialogDescription className="mt-1">{description}</DialogDescription>}
        {children}
      </DialogContent>
    </Dialog>
  )
}

type BodyProps<Values extends FieldValues, Output> = FormSave<Values, Output> & {
  onCancel: () => void
  /** The button that saves: "Save" unless the form does something else, such as "Move to Proposal". */
  saveLabel?: string
  children: ReactNode
}

/** The fields, with Cancel and Save under them. */
export function FormBody<Values extends FieldValues, Output>({
  onCancel,
  saveLabel = 'Save',
  children,
  ...save
}: BodyProps<Values, Output>) {
  const submit = useFormSubmit(save)
  const { isSubmitting, errors } = save.form.formState

  return (
    <form noValidate onSubmit={submit} className="mt-4 flex min-h-0 flex-col">
      {/* The margin and padding leave room for the focus rings where the fields scroll. */}
      <div className="-mx-6 grid min-h-0 grid-cols-2 gap-x-4 gap-y-4 overflow-y-auto px-6 pt-1 pb-2">{children}</div>
      <FormError>{errors.root?.message}</FormError>
      <DialogFooter className="mt-5">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {saveLabel}
        </Button>
      </DialogFooter>
    </form>
  )
}
