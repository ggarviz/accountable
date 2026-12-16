import { useId, type ReactNode } from 'react'
import { cn } from 'cn'

type Props = {
  title: string
  /** On the right of the title, in muted ink. */
  note?: ReactNode
  className?: string
  children: ReactNode
}

/** A white panel of the dashboard, named by its heading. */
export function Panel({ title, note, className, children }: Props) {
  const id = useId()
  return (
    <section aria-labelledby={id} className={cn('rounded-panel bg-panel px-7 py-6 shadow-soft', className)}>
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4">
        <h2 id={id} className="text-base/6 font-semibold">
          {title}
        </h2>
        {note && <p className="text-[13.5px]/6 text-muted-ink">{note}</p>}
      </header>
      {children}
    </section>
  )
}
