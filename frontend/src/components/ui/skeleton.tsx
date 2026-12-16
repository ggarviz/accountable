import type * as React from 'react'
import { cn } from 'cn'

function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return <div aria-hidden className={cn('animate-pulse rounded-lg bg-lane', className)} {...props} />
}

export { Skeleton }
