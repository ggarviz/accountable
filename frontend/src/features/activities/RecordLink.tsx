import { cn } from 'cn'
import { Link } from 'react-router'

import { linkClass } from '@/lib/styles'
import type { Related } from './activity'

/** A link to the contact or deal an entry belongs to. */
export function RecordLink({ type, id, name, className }: Related & { className?: string }) {
  return (
    <Link to={`/${type}s/${id}`} className={cn(linkClass, 'wrap-anywhere', className)}>
      {name}
    </Link>
  )
}

/** "on Website redesign", "with Maria Chen" */
export function RelatedTo(related: Related & { className?: string }) {
  return (
    <>
      {related.type === 'deal' ? 'on' : 'with'} <RecordLink {...related} />
    </>
  )
}
