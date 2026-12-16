/** F-24: every page says so when its data can't be loaded, rather than staying blank or loading for ever (4.4). */

import { render, screen } from '@testing-library/react'
import { beforeEach, expect, it, test, vi } from 'vitest'

import { fakeServer } from '@/test/app'
import { App } from './App'

beforeEach(() => {
  vi.stubGlobal('fetch', async () => new Response('{}', { status: 500 }))
})

function open(address: string) {
  window.history.replaceState(null, '', address)
  render(<App />)
}

test.each([
  ['/', "Couldn't load the dashboard."],
  ['/organizations', "Couldn't load the organizations."],
  ['/contacts', "Couldn't load the contacts."],
  ['/deals', "Couldn't load the deals."],
  ['/pipeline', "Couldn't load the deals."],
  ['/organizations/1', "Couldn't load the organization"],
  ['/contacts/1', "Couldn't load the contact"],
  ['/deals/1', "Couldn't load the deal"],
])('%s', async (address, message) => {
  open(address)
  expect(await screen.findByText(message)).toBeVisible()
  // It's an error of the server's, which did answer, and not a record that's gone.
  expect(screen.queryByText(/Can't reach Accountable's server/)).not.toBeInTheDocument()
  expect(screen.queryByText(/doesn't exist/)).not.toBeInTheDocument()
})

it("shows a record whose timeline can't be loaded", async () => {
  const contact = { id: 2, first_name: 'Maria', last_name: 'Chen', name: 'Maria Chen', status: 'lead', deals: [] }
  fakeServer({
    'GET /contacts/2': { body: contact },
    'GET /contacts/2/timeline': { status: 500, body: {} },
  })
  open('/contacts/2')
  expect(await screen.findByText("Couldn't load the timeline.")).toBeVisible()
  expect(screen.getByRole('heading', { level: 1, name: 'Maria Chen' })).toBeVisible()
})
