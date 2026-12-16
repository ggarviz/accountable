import { cn } from 'cn'
import { Link } from 'react-router'

import { linkClass } from '@/lib/styles'
import { compareNames, type Contact } from './contact'
import { StatusBadge } from './StatusBadge'

/** The contacts at an organization, on its page (ORG-3). */
export function ContactList({ contacts }: { contacts: Contact[] }) {
  if (contacts.length === 0) return <p className="text-muted-ink">No contacts yet.</p>
  return (
    <ul className="flex flex-col gap-3.5">
      {contacts.toSorted(compareNames).map((contact) => (
        <li key={contact.id} className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link to={`/contacts/${contact.id}`} className={cn(linkClass, 'wrap-anywhere')}>
              {contact.name}
            </Link>
            {contact.job_title && <p className="mt-0.5 text-xs/5 text-muted-ink">{contact.job_title}</p>}
          </div>
          <StatusBadge status={contact.status} />
        </li>
      ))}
    </ul>
  )
}
