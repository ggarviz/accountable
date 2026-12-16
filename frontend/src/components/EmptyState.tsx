import type { ReactNode } from 'react'

/** What's missing, in one line, and the action that fills it (5.5). */
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 px-6 py-16 text-center">
      <p className="font-serif text-2xl/8 text-muted-ink">{children}</p>
      {action}
    </div>
  )
}
