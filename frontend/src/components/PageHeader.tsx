import { useEffect, type ReactNode } from 'react'

/** The page's one main heading, the browser tab's title, and the page's own controls on the right. */
export function PageHeader({ title, actions }: { title: string; actions?: ReactNode }) {
  useEffect(() => {
    document.title = `${title} – Accountable`
  }, [title])

  return (
    <header className="mb-5 flex min-h-10 items-center justify-between gap-6">
      <h1 className="text-[28px]/9 font-semibold tracking-[-0.015em]">{title}</h1>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  )
}
