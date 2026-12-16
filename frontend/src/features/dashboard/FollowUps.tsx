import { useLayoutEffect, useRef, useState } from 'react'
import { cn } from 'cn'
import { toast } from 'sonner'

import { AlertPill } from '@/components/AlertPill'
import { Checkbox } from '@/components/ui/checkbox'
import { FOLLOW_UP_FAILED } from '@/features/activities/activity'
import { useSaveActivity } from '@/features/activities/queries'
import { RecordLink } from '@/features/activities/RecordLink'
import { formatDate, formatDaysAway, formatNumber } from '@/lib/format'
import { NothingLogged } from './NothingLogged'
import { Panel } from './Panel'
import type { FollowUp } from './queries'

/** What's overdue, then what's due in the next 14 days (DASH-7). */
export function FollowUps({ followUps }: { followUps: FollowUp[] }) {
  // Those ticked go at once, while the server saves them.
  const [ticked, setTicked] = useState<number[]>([])
  const left = followUps.filter(({ activity_id }) => !ticked.includes(activity_id))
  const lists = useRef<HTMLDivElement>(null)
  const focusAt = useRef<number | null>(null)

  // The row with the focus has gone, so the focus goes to the one that took its place (A11Y-2).
  useLayoutEffect(() => {
    if (focusAt.current === null) return
    const boxes = lists.current!.querySelectorAll<HTMLElement>('[role=checkbox]')
    ;(boxes[Math.min(focusAt.current, boxes.length - 1)] ?? lists.current!).focus()
    focusAt.current = null
  }, [ticked])

  const tick = (id: number) => {
    focusAt.current = left.findIndex(({ activity_id }) => activity_id === id)
    setTicked((ids) => [...ids, id])
  }
  const untick = (id: number) => setTicked((ids) => ids.filter((other) => other !== id))

  const groups = [
    { title: 'Overdue', overdue: true, rows: left.filter(({ days }) => days < 0) },
    { title: 'Next 14 days', overdue: false, rows: left.filter(({ days }) => days >= 0) },
  ]
  return (
    <Panel title="Follow-ups" note="Overdue and next 14 days" className="col-span-5">
      <div ref={lists} tabIndex={-1} className="space-y-4 outline-none">
        {left.length === 0 && <NothingLogged>Nothing to follow up.</NothingLogged>}
        {groups.map(
          ({ title, overdue, rows }) =>
            rows.length > 0 && (
              <div key={title}>
                <h3
                  className={cn(
                    'mb-2 flex items-center gap-2 text-[13px] font-semibold',
                    overdue && 'text-raspberry-ink',
                  )}
                >
                  {title}
                  <span
                    className={cn(
                      'num rounded-full px-2 text-xs/5',
                      overdue ? 'bg-raspberry-ink text-white' : 'bg-lane',
                    )}
                  >
                    {formatNumber(rows.length)}
                  </span>
                </h3>
                <ul aria-label={title} className="space-y-1">
                  {rows.map((followUp) => (
                    <Row key={followUp.activity_id} followUp={followUp} onTick={tick} onFailed={untick} />
                  ))}
                </ul>
              </div>
            ),
        )}
      </div>
    </Panel>
  )
}

type RowProps = { followUp: FollowUp; onTick: (id: number) => void; onFailed: (id: number) => void }

function Row({ followUp: { activity_id, description, follow_up_date, days, related }, onTick, onFailed }: RowProps) {
  const { mutateAsync: save } = useSaveActivity(activity_id)

  async function markDone() {
    onTick(activity_id)
    try {
      await save({ follow_up_done: true })
      toast.success('Follow-up done.')
    } catch {
      onFailed(activity_id)
      toast.error(FOLLOW_UP_FAILED)
    }
  }

  return (
    <li className="flex items-center gap-3 rounded-card px-1 py-1.5 transition-colors hover:bg-page">
      <Checkbox className="mr-0.5" aria-label={`Done: ${description}`} checked={false} onCheckedChange={markDone} />
      <DateChip date={follow_up_date} days={days} />
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 font-medium wrap-anywhere">{description}</p>
        <RecordLink {...related} className="text-[12.5px]/5 font-normal" />
      </div>
      {days < 0 ? (
        <AlertPill className="px-2 text-[11.5px]/[22px]">{formatDaysAway(days)}</AlertPill>
      ) : (
        <span className="text-[12.5px] whitespace-nowrap text-muted-ink">{formatDaysAway(days)}</span>
      )}
    </li>
  )
}

/** The day, large, with its month under it: Raspberry when overdue, Sea Green today (5.5). */
function DateChip({ date, days }: { date: string; days: number }) {
  const text = formatDate(date)
  const [month, day] = text.replace(',', '').split(' ')
  return (
    <time
      dateTime={date}
      className={cn(
        'grid size-[46px] shrink-0 place-content-center rounded-card text-center',
        days < 0 ? 'bg-raspberry-tint' : days === 0 ? 'bg-sea' : 'bg-lane',
      )}
    >
      <span className="sr-only">{text}</span>
      <span aria-hidden className={cn('num text-[19px]/5 font-bold', days < 0 && 'text-raspberry-ink')}>
        {day}
      </span>
      <span aria-hidden className={cn('text-[11px]/[13px]', days === 0 ? 'text-ink' : 'text-muted-ink')}>
        {month}
      </span>
    </time>
  )
}
