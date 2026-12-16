/** Renders a component the way the app does, with a made-up server. */

import type { ReactElement } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'

import { TooltipProvider } from '@/components/ui/tooltip'

export function renderInApp(ui: ReactElement, { address = '/' } = {}) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <TooltipProvider>
        <MemoryRouter initialEntries={[address]} useTransitions={false}>
          {ui}
        </MemoryRouter>
      </TooltipProvider>
    </QueryClientProvider>,
  )
}

type Reply = { status?: number; body: unknown }

/**
 * Answers the app's calls from a list such as `{ 'GET /deals': { body: [] } }`. Anything else gets an
 * empty list. Returns the calls that save something.
 */
export function fakeServer(replies: Record<string, Reply> = {}) {
  const saved: { call: string; body: unknown }[] = []
  vi.stubGlobal('fetch', async (url: string, { method = 'GET', body }: RequestInit = {}) => {
    const call = `${method} ${url.replace('/api', '')}`
    if (method !== 'GET') saved.push({ call, body: body === undefined ? undefined : JSON.parse(String(body)) })
    const { status = 200, body: reply } = replies[call] ?? { body: [] }
    return new Response(JSON.stringify(reply), { status })
  })
  return saved
}
