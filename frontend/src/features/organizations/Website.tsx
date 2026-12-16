import { ExternalLinkIcon } from 'lucide-react'

import { linkClass } from '@/lib/styles'
import { shortWebsite } from './organization'

/** An organization's website, which opens in a new tab (ORG-4). */
export function Website({ href }: { href: string }) {
  if (!/^https?:\/\//i.test(href)) return href
  return (
    <a href={href} target="_blank" rel="noreferrer" className={linkClass}>
      {shortWebsite(href)}
      <ExternalLinkIcon aria-hidden className="ml-1 inline size-3 align-baseline" />
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  )
}
