/**
 * What every end-to-end test uses:
 * - the browser's clock, fixed at December 15, 2026, 10:00 AM, the same day as the backend's;
 * - a guard that fails the test on a console error, a page error or a request that leaves this
 *   computer (RUN-5);
 * - `api`, which creates records through the API, with names no other test uses.
 */

import { expect, test as base, type APIRequestContext, type Locator, type Page } from '@playwright/test'

const NOW = new Date('2026-12-15T10:00:00-08:00')
const THIS_COMPUTER = new Set(['127.0.0.1', 'localhost'])

type Saved = { id: number; name: string }

class Guard {
  readonly problems: string[] = []
  private readonly expected: RegExp[] = []

  /** For a test that causes an error on purpose. */
  expect(problem: RegExp) {
    this.expected.push(problem)
  }

  add(problem: string) {
    if (!this.expected.some((pattern) => pattern.test(problem))) this.problems.push(problem)
  }
}

class Api {
  private readonly request: APIRequestContext

  constructor(request: APIRequestContext) {
    this.request = request
  }

  async get<T>(path: string): Promise<T> {
    const reply = await this.request.get(`/api${path}`)
    expect(reply.ok(), `GET ${path}`).toBe(true)
    return reply.json()
  }

  async post<T = Saved>(path: string, data: object): Promise<T> {
    const reply = await this.request.post(`/api${path}`, { data })
    expect(reply.ok(), `POST ${path}: ${await reply.text()}`).toBe(true)
    return reply.json()
  }

  organization(fields: object = {}) {
    return this.post('/organizations', { name: unique('Organization'), ...fields })
  }

  contact(fields: object = {}) {
    return this.post('/contacts', { first_name: 'Robin', last_name: unique('Contact'), ...fields })
  }

  deal(fields: object = {}) {
    return this.post('/deals', { name: unique('Deal'), value_cents: 100_000, close_date: '2027-02-01', ...fields })
  }

  /** A note from yesterday, on the `contact_id` or `deal_id` given. */
  activity(fields: object) {
    return this.post<{ id: number }>('/activities', {
      description: unique('Activity'),
      occurred_at: '2026-12-14T18:00:00Z',
      ...fields,
    })
  }
}

let counter = 0

/** A name no other record has: "Deal t3". */
export function unique(word: string): string {
  counter += 1
  return `${word} t${counter}x${process.pid}`
}

export const test = base.extend<{ api: Api; guard: Guard }>({
  api: async ({ request }, use) => use(new Api(request)),

  guard: [
    async ({ page }, use) => {
      const guard = new Guard()
      page.on('console', (message) => {
        if (message.type() === 'error') guard.add(`Console error: ${message.text()}`)
      })
      page.on('pageerror', (error) => guard.add(`Page error: ${error.message}`))
      page.on('request', (request) => {
        const url = new URL(request.url())
        if (/^(http|ws)/.test(url.protocol) && !THIS_COMPUTER.has(url.hostname)) {
          guard.add(`Request to another computer: ${request.url()}`)
        }
      })
      await page.clock.setFixedTime(NOW)
      await use(guard)
      expect(guard.problems).toEqual([])
    },
    { auto: true },
  ],
})

export { expect }

/** The table's row for the record with this name. */
export function rowOf(page: Page, name: string): Locator {
  return page.getByRole('row').filter({ has: page.getByRole('rowheader', { name, exact: true }) })
}

/** The names in the table's first column, top first, once it has loaded. */
export async function rowNames(page: Page): Promise<string[]> {
  await expect(page.getByRole('rowheader').first()).toBeVisible()
  return page.getByRole('rowheader').allTextContents()
}

/** The entries of the timeline on a record's page, newest first. */
export function timeline(page: Page): Locator {
  return page.getByRole('region', { name: 'Timeline' }).getByRole('listitem')
}

/** On a deal's page, moves it to Won or Lost with the stage bar, and confirms (DEAL-8). */
export async function closeDeal(page: Page, stage: 'Won' | 'Lost') {
  await page.getByRole('button', { name: `Move to ${stage}` }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: `Move to ${stage}` }).click()
  await expect(page.getByRole('button', { name: `${stage}, the current stage` })).toBeVisible()
}

/** Picks an option of a select, such as a deal's stage. */
export async function choose(page: Page, label: string, option: string) {
  await page.getByRole('dialog').getByLabel(label, { exact: true }).click()
  await page.getByRole('option', { name: option, exact: true }).click()
}

/** Picks a record from a searchable list, such as a deal's organization. */
export async function pick(page: Page, label: string, name: string) {
  await page.getByRole('dialog').getByRole('combobox', { name: label }).click()
  await page.getByPlaceholder(/^Search/).last().fill(name)
  await page.getByRole('option', { name }).click()
}
