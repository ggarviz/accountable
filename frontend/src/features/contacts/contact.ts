import type { Deal } from '@/features/deals/deal'
import { formatCount } from '@/lib/format'

export type Status = 'lead' | 'qualified' | 'customer'

/** The contact statuses, in order, with their colors (Decision 4). */
export const STATUSES: { id: Status; label: string; color: string; tint: string }[] = [
  { id: 'lead', label: 'Lead', color: '#FFC145', tint: '#FFF6E3' },
  { id: 'qualified', label: 'Qualified', color: '#F78C6B', tint: '#FEEEE9' },
  { id: 'customer', label: 'Customer', color: '#06D6A0', tint: '#E6FBF5' },
]

export type Contact = {
  id: number
  first_name: string
  last_name: string | null
  /** The full name, worked out by the backend. */
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  organization_id: number | null
  organization_name: string | null
  status: Status
  created_at: string
  updated_at: string
}

/** A contact as their own page shows them. */
export type ContactDetail = Contact & {
  /** The deals they are the main contact for. */
  deals: Deal[]
}

/** The fields a form saves. */
export type ContactFields = Pick<
  Contact,
  'first_name' | 'last_name' | 'email' | 'phone' | 'job_title' | 'organization_id' | 'status'
>

export type ContactDeleteImpact = { deal_count: number; activity_count: number }

type Name = Pick<Contact, 'first_name' | 'last_name'>

/** "Maria Chen", or the first name alone (CON-2). */
export function fullName({ first_name, last_name }: Name): string {
  return last_name ? `${first_name} ${last_name}` : first_name
}

const collator = new Intl.Collator('en-US', { sensitivity: 'base' })

/** By last name, then first name. A contact with no last name goes by the first name (CON-2). */
export function compareNames(a: Name, b: Name): number {
  return (
    collator.compare(a.last_name ?? a.first_name, b.last_name ?? b.first_name) ||
    collator.compare(a.first_name, b.first_name)
  )
}

/** What deleting a contact does, under "Delete Maria Chen?" (DEL-1). */
export function describeContactDelete(name: string, { deal_count, activity_count }: ContactDeleteImpact): string {
  const sentences = [
    deal_count > 0 &&
      `The ${formatCount(deal_count, 'deal', 'deals')} with ${name} as main contact will stay, with no main contact.`,
    activity_count > 0 &&
      `The ${formatCount(activity_count, 'activity', 'activities')} logged on ${name} will be deleted.`,
    "This can't be undone.",
  ]
  return sentences.filter(Boolean).join(' ')
}
