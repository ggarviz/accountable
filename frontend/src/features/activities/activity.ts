import { MailIcon, PhoneIcon, StickyNoteIcon, type LucideIcon } from 'lucide-react'

import type { Stage } from '@/features/deals/deal'

export type ActivityType = 'note' | 'call' | 'email'

type TypeInfo = { id: ActivityType; label: string; icon: LucideIcon; /** Its icon tile's colors (5.5). */ tile: string }

export const ACTIVITY_TYPES: TypeInfo[] = [
  { id: 'note', label: 'Note', icon: StickyNoteIcon, tile: 'bg-coral-tint text-coral-ink' },
  { id: 'call', label: 'Call', icon: PhoneIcon, tile: 'bg-cerulean-tint text-cerulean-ink' },
  { id: 'email', label: 'Email', icon: MailIcon, tile: 'bg-marigold-tint text-marigold-ink' },
]

export function activityType(type: ActivityType): TypeInfo {
  return ACTIVITY_TYPES.find(({ id }) => id === type)!
}

/** The record an entry belongs to. */
export type Related = { type: 'contact' | 'deal'; id: number; name: string }

export type Activity = {
  kind: 'activity'
  id: number
  at: string
  type: ActivityType
  description: string
  occurred_at: string
  follow_up_date: string | null
  follow_up_done: boolean
  /** Not done, with its date in the past (ACT-4). The backend works it out. */
  overdue: boolean
  contact_id: number | null
  deal_id: number | null
  related: Related
}

export type StageChange = {
  kind: 'stage_change'
  id: number
  at: string
  deal_id: number
  from_stage: Stage
  to_stage: Stage
  related: Related
}

/** An entry of a timeline, or of the dashboard's recent activity. */
export type Entry = Activity | StageChange

/** The fields that can be saved. */
export type ActivityFields = Pick<
  Activity,
  'type' | 'description' | 'occurred_at' | 'follow_up_date' | 'follow_up_done'
>

/** A new activity belongs to one contact or one deal (ACT-1). Logged with no time, it happened now. */
export type NewActivity = Pick<ActivityFields, 'type' | 'description' | 'follow_up_date'> &
  Partial<Pick<ActivityFields, 'occurred_at'>> &
  ({ contact_id: number } | { deal_id: number })

/** The message when a follow-up can't be marked done. */
export const FOLLOW_UP_FAILED = "Couldn't save the follow-up. Try again."

/** The title and text of the dialog that deletes an activity (DEL-1). */
export function describeActivityDelete(type: ActivityType): { title: string; text: string } {
  return { title: `Delete this ${activityType(type).label.toLowerCase()}?`, text: "This can't be undone." }
}
