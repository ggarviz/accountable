/** Every TanStack Query key, in one place, so a change in one area can refresh another. */

import type { QueryClient } from '@tanstack/react-query'

export const queryKeys = {
  organizations: ['organizations'],
  contacts: ['contacts'],
  deals: ['deals'],
  /** Not under its record's key: refreshing the records mustn't ask about one just deleted. */
  deleteImpact: (path: string) => ['delete-impact', path],
} as const

/**
 * Load the records again after any change to one.
 *
 * Every kind shows something of the others: a won deal makes a contact a customer, and an
 * organization's name and totals show on its contacts and deals. So they're all refreshed together.
 * Only those on the screen load now; the rest load when they're next opened.
 */
export async function refreshRecords(client: QueryClient): Promise<void> {
  await Promise.all(
    [queryKeys.organizations, queryKeys.contacts, queryKeys.deals].map((queryKey) =>
      client.invalidateQueries({ queryKey }),
    ),
  )
}
