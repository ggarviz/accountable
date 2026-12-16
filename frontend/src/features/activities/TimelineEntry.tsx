import { useRef, type ReactNode } from 'react'
import { cn } from 'cn'
import { CalendarClockIcon, EllipsisIcon, PencilIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'

import { AlertPill } from '@/components/AlertPill'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { stageInfo } from '@/features/deals/deal'
import { formatDate, formatDateTime } from '@/lib/format'
import { activityType, FOLLOW_UP_FAILED, type Activity, type Entry } from './activity'
import { EntryTile } from './EntryTile'
import { useSaveActivity } from './queries'
import { RelatedTo } from './RecordLink'

type Props = {
  entry: Entry
  /** Name the record it belongs to, when that isn't the page's own. */
  showRelated: boolean
  onEdit: (activity: Activity) => void
  onDelete: (activity: Activity) => void
}

/** One entry of a timeline: an activity or a change of stage (5.5). */
export function TimelineEntry({ entry, showRelated, onEdit, onDelete }: Props) {
  const related = showRelated && <RelatedTo {...entry.related} />

  if (entry.kind === 'stage_change') {
    return (
      <Row
        entry={entry}
        title={`Moved from ${stageInfo(entry.from_stage).label} to ${stageInfo(entry.to_stage).label}`}
        related={related}
      />
    )
  }
  return (
    <Row
      entry={entry}
      title={activityType(entry.type).label}
      related={related}
      menu={<Menu activity={entry} onEdit={onEdit} onDelete={onDelete} />}
    >
      <p className="mt-0.5 wrap-anywhere whitespace-pre-line">{entry.description}</p>
      {entry.follow_up_date && <FollowUp activity={entry} date={entry.follow_up_date} />}
    </Row>
  )
}

type RowProps = {
  entry: Entry
  title: string
  related: ReactNode
  menu?: ReactNode
  children?: ReactNode
}

function Row({ entry, title, related, menu, children }: RowProps) {
  return (
    // The line joins the entry's icon to the next one's.
    <li className="relative flex gap-4 pb-6 before:absolute before:top-11 before:bottom-2 before:left-[16.5px] before:w-px before:bg-divider last:pb-0 last:before:hidden">
      <EntryTile entry={entry} />
      <div className="min-w-0 flex-1 pt-2">
        <div className="flex items-baseline justify-between gap-4">
          <p className="min-w-0 wrap-anywhere">
            <span className="font-semibold">{title}</span> {related}
          </p>
          <time dateTime={entry.at} className="shrink-0 text-[12.5px]/5 text-muted-ink">
            {formatDateTime(entry.at)}
          </time>
        </div>
        {children}
      </div>
      {/* Kept free on a stage change too, so the times line up. */}
      <div className="-mr-2 w-8 shrink-0 pt-0.5">{menu}</div>
    </li>
  )
}

function FollowUp({ activity, date }: { activity: Activity; date: string }) {
  const save = useSaveActivity(activity.id)
  // Shown at once, while the server saves it.
  const done = save.isPending ? (save.variables.follow_up_done ?? activity.follow_up_done) : activity.follow_up_done

  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
      <span className={cn('inline-flex items-center gap-1.5', done && 'text-muted-ink')}>
        <CalendarClockIcon aria-hidden className="size-4 text-muted-ink" />
        Follow up by {formatDate(date)}
      </span>
      {activity.overdue && !done && <AlertPill>Overdue</AlertPill>}
      <label className="inline-flex min-h-6 cursor-pointer items-center gap-2 font-medium">
        <Checkbox
          aria-label={`Done: ${activity.description}`}
          checked={done}
          onCheckedChange={(next) =>
            save.mutate(
              { follow_up_done: next === true },
              { onError: () => toast.error(FOLLOW_UP_FAILED) },
            )
          }
        />
        Done
      </label>
    </div>
  )
}

function Menu({ activity, onEdit, onDelete }: Pick<Props, 'onEdit' | 'onDelete'> & { activity: Activity }) {
  const name = `${activityType(activity.type).label} of ${formatDateTime(activity.at)}: edit or delete`
  // The dialog opens once the menu has closed and given the focus back to its button. Any earlier, and
  // the dialog couldn't give it back there in its turn (A11Y-3).
  const chosen = useRef<((activity: Activity) => void) | null>(null)

  return (
    <DropdownMenu>
      <Tooltip>
        <TooltipTrigger asChild>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={name}>
              <EllipsisIcon />
            </Button>
          </DropdownMenuTrigger>
        </TooltipTrigger>
        <TooltipContent>Edit or delete</TooltipContent>
      </Tooltip>
      <DropdownMenuContent
        onCloseAutoFocus={() => {
          chosen.current?.(activity)
          chosen.current = null
        }}
      >
        <DropdownMenuItem onSelect={() => (chosen.current = onEdit)}>
          <PencilIcon />
          Edit
        </DropdownMenuItem>
        <DropdownMenuItem variant="destructive" onSelect={() => (chosen.current = onDelete)}>
          <Trash2Icon />
          Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
