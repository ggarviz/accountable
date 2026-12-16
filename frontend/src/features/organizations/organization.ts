import type { Contact } from '@/features/contacts/contact'
import type { Deal } from '@/features/deals/deal'
import { formatCount } from '@/lib/format'

export type Organization = {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  open_deal_count: number
  open_value_cents: number
  created_at: string
  updated_at: string
}

/** An organization as its own page shows it. */
export type OrganizationDetail = Organization & { contacts: Contact[]; deals: Deal[] }

/** The fields a form saves. */
export type OrganizationFields = Pick<Organization, 'name' | 'website' | 'industry' | 'notes'>

export type OrganizationDeleteImpact = { contact_count: number; deal_count: number }

/** What deleting an organization does, under "Delete Brightline Logistics?" (DEL-1). */
export function describeOrganizationDelete({ contact_count, deal_count }: OrganizationDeleteImpact): string {
  const staying = [
    contact_count > 0 && formatCount(contact_count, 'contact', 'contacts'),
    deal_count > 0 && formatCount(deal_count, 'deal', 'deals'),
  ].filter(Boolean)
  const stay = staying.length > 0 ? `Its ${staying.join(' and ')} will stay, with no organization. ` : ''
  return `${stay}This can't be undone.`
}

/** A website as the table shows it: "brightline.example", without https:// or a last slash. */
export function shortWebsite(website: string): string {
  return website.replace(/^https?:\/\//i, '').replace(/\/$/, '')
}
