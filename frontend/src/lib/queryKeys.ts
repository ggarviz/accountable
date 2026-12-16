/** Every TanStack Query key, in one place, so a change in one area can refresh another. */

import { partialMatchKey, type QueryClient, type QueryKey } from '@tanstack/react-query'

export type RecordRef = { type: 'organization' | 'contact' | 'deal'; id: number }

export const queryKeys = {
  organizations: ['organizations'],
  contacts: ['contacts'],
  deals: ['deals'],
  dashboard: ['dashboard'],
  /** One record, as its page shows it. Under its list's key, so refreshing the list's kind refreshes it. */
  record: ({ type, id }: RecordRef) => [`${type}s`, id],
  /** Under its record's key, for the same reason. */
  timeline: ({ type, id }: RecordRef) => [`${type}s`, id, 'timeline'],
  /** Not under its record's key: refreshing the records mustn't ask about one just deleted. */
  deleteImpact: (path: string) => ['delete-impact', path],
} as const

/**
 * Load the records again after any change to one, or to an activity.
 *
 * Every kind shows something of the others: a won deal makes a contact a customer, and an
 * organization's name and totals show on its contacts and deals. An activity shows in up to three
 * timelines. The dashboard shows something of them all (DASH-9). So they're all refreshed together.
 * Only those on the screen load now; the rest load when they're next opened.
 *
 * `deleted` is the record just deleted, if any. Its page is still open at that moment, and mustn't ask
 * for it again.
 */
export async function refreshRecords(client: QueryClient, deleted?: RecordRef): Promise<void> {
  const isGone = (key: QueryKey) => deleted !== undefined && partialMatchKey(key, queryKeys.record(deleted))
  await Promise.all(
    [queryKeys.organizations, queryKeys.contacts, queryKeys.deals, queryKeys.dashboard].map((queryKey) =>
      client.invalidateQueries({ queryKey, predicate: (query) => !isGone(query.queryKey) }),
    ),
  )
}
