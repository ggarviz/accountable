import type * as React from 'react'
import { cn } from 'cn'

import { controlClass } from '@/components/ui/input'

function Textarea({ className, ...props }: React.ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(controlClass, 'field-sizing-content max-h-60 min-h-20 py-2', className)}
      {...props}
    />
  )
}

export { Textarea }
