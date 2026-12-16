import type * as React from 'react'
import { cn } from 'cn'

/** Shared by the text boxes, the select and the searchable list's button. */
export const controlClass =
  'w-full min-w-0 rounded-control border border-control bg-white px-3 text-sm transition-colors aria-invalid:border-raspberry-ink disabled:cursor-not-allowed disabled:opacity-50'

function Input({ className, ...props }: React.ComponentProps<'input'>) {
  return <input data-slot="input" className={cn(controlClass, 'h-10', className)} {...props} />
}

export { Input }
