import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { ServerOffIcon } from 'lucide-react'

import { api, useServerReachable } from '@/lib/api'

const CHECK_EVERY_MS = 3000

/** Says the server can't be reached. It keeps checking, and loads the page's data again once it can. */
export function ServerBanner() {
  const reachable = useServerReachable()
  const client = useQueryClient()

  useEffect(() => {
    if (reachable) return
    const timer = setInterval(() => {
      api.get('/health').then(
        () => client.invalidateQueries(),
        () => {}, // Still down: the banner stays.
      )
    }, CHECK_EVERY_MS)
    return () => clearInterval(timer)
  }, [reachable, client])

  if (reachable) return null
  return (
    <div role="alert" className="mx-8 mt-4 flex items-center gap-3 rounded-2xl bg-raspberry-tint px-5 py-3 font-medium">
      <ServerOffIcon aria-hidden className="size-4 shrink-0 text-raspberry-ink" />
      Can't reach Accountable's server. Check that it's running.
    </div>
  )
}
