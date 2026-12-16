import { useEffect, type ReactNode } from 'react'

type Props = {
  title: string
  /** Beside the title: a record's stage or status. */
  badge?: ReactNode
  actions?: ReactNode
}

/** The page's one main heading, the browser tab's title, and the page's own controls on the right. */
export function PageHeader({ title, badge, actions }: Props) {
  useEffect(() => {
    document.title = `${title} – Accountable`
  }, [title])

  return (
    <header className="mb-5 flex min-h-10 items-center justify-between gap-6">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <h1 className="text-[28px]/9 font-semibold tracking-[-0.015em] wrap-anywhere">{title}</h1>
        {badge}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}
