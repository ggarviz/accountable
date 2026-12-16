import type { ReactNode } from 'react'
import { cn } from 'cn'

/** A record's fields, one a line: Detail and its value. */
export function DetailList({ children }: { children: ReactNode }) {
  return <dl className="flex flex-col gap-3">{children}</dl>
}

/** A field with nothing in it says "None", so it's clear what could be filled in. */
export function Detail({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3">
      <dt className="text-xs/5 font-medium text-muted-ink">{label}</dt>
      <dd className={cn('wrap-anywhere', className)}>{children || <span className="text-muted-ink">None</span>}</dd>
    </div>
  )
}
