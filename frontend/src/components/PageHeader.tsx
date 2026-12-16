import type { ReactNode } from 'react'
import { cn } from 'cn'

import { usePageTitle } from '@/lib/usePageTitle'

type Props = {
  title: string
  /** Beside the title: a record's stage or status. */
  badge?: ReactNode
  /** Under the title: the dashboard's date. */
  subtitle?: string
  actions?: ReactNode
}

/** The page's one main heading, the browser tab's title, and the page's own controls on the right. */
export function PageHeader({ title, badge, subtitle, actions }: Props) {
  usePageTitle(title)

  return (
    <header className={cn('mb-5 flex min-h-10 justify-between gap-6', subtitle ? 'items-end' : 'items-center')}>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 className="text-[28px]/9 font-semibold tracking-[-0.015em] wrap-anywhere">{title}</h1>
          {badge}
        </div>
        {subtitle && <p className="font-serif text-xl/7 text-muted-ink italic">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </header>
  )
}
