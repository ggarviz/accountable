import type { ReactNode } from 'react'
import { cn } from 'cn'
import { CheckIcon, type LucideIcon } from 'lucide-react'
import { Link, NavLink } from 'react-router'

export type Section = { to: string; label: string; icon: LucideIcon }

type Props = {
  sections: Section[]
  /** The button on the right, on every page. */
  action: ReactNode
}

export function TopBar({ sections, action }: Props) {
  return (
    <header className="mx-8 mt-4 flex h-16 items-center gap-3 rounded-2xl bg-panel pr-3 pl-5 shadow-soft xl:gap-6">
      <Link to="/" className="flex items-center gap-2.5 rounded-lg text-[17px] font-semibold tracking-[-0.01em]">
        <span aria-hidden className="grid size-7 place-items-center rounded-lg bg-ink text-sea">
          <CheckIcon className="size-4" strokeWidth={3} />
        </span>
        Accountable
      </Link>
      <nav aria-label="Sections" className="flex gap-1 xl:ml-3">
        {sections.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              cn(
                'inline-flex h-10 items-center gap-2 rounded-control px-2.5 font-medium transition-colors xl:px-3.5',
                isActive ? 'bg-ink text-white' : 'hover:bg-page',
              )
            }
          >
            {({ isActive }) => (
              <>
                <Icon aria-hidden className={cn('size-[17px]', isActive && 'text-sea')} />
                {label}
              </>
            )}
          </NavLink>
        ))}
      </nav>
      <div className="ml-auto">{action}</div>
    </header>
  )
}
