import { useId, type ReactNode } from 'react'
import { cn } from 'cn'

import { Label } from '@/components/ui/label'

type ControlProps = {
  id: string
  'aria-invalid': boolean
  'aria-describedby': string | undefined
  'aria-required': boolean | undefined
}

type Props = {
  label: string
  required?: boolean
  error?: string
  /** Shown under the control while there's no error. */
  hint?: string
  className?: string
  /** Renders the control, with the attributes that tie it to its label and error. */
  children: (control: ControlProps) => ReactNode
}

/** A form field: its label above it and its error under it (5.5, FMT-5). */
export function Field({ label, required, error, hint, className, children }: Props) {
  const id = useId()
  const noteId = `${id}-note`
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      <div className="flex items-baseline justify-between gap-2">
        <Label htmlFor={id}>{label}</Label>
        {required && (
          <span aria-hidden className="text-xs text-muted-ink">
            Required
          </span>
        )}
      </div>
      {children({
        id,
        'aria-invalid': error !== undefined,
        'aria-describedby': error || hint ? noteId : undefined,
        'aria-required': required || undefined,
      })}
      {(error || hint) && (
        <p id={noteId} className={cn('text-xs', error ? 'font-medium text-raspberry-ink' : 'text-muted-ink')}>
          {error ?? hint}
        </p>
      )}
    </div>
  )
}
