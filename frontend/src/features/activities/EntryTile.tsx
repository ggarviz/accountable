import { cn } from 'cn'
import { ArrowRightIcon } from 'lucide-react'

import { activityType, type Entry } from './activity'

/** The icon of an entry's kind, on its color (5.5). */
export function EntryTile({ entry }: { entry: Entry }) {
  const { icon: Icon, tile } =
    entry.kind === 'activity' ? activityType(entry.type) : { icon: ArrowRightIcon, tile: 'bg-ink text-sea' }
  return (
    <span aria-hidden className={cn('grid size-[34px] shrink-0 place-items-center rounded-[11px]', tile)}>
      <Icon className="size-4" />
    </span>
  )
}
