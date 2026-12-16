/** E-28 to E-33: the dashboard (DASH). */

import type { Locator, Page } from '@playwright/test'

import { cardOf, columnOf, expect, tabTo, test, timeline, unique } from './fixtures'

/** The rows of a chart's hidden table, without its headings. */
function rowsOf(page: Page, chart: string): Locator {
  return page.getByRole('table', { name: chart }).getByRole('row').filter({ has: page.getByRole('rowheader') })
}

const REVENUE = 'Revenue won by month'
const WON_LOST = 'Deals won and lost by month'
const FUNNEL = 'Deals that reached each stage'

/** "$1,234.56" in cents */
const cents = (amount: string) => Math.round(Number(amount.replace(/[$,]/g, '')) * 100)

const results = (page: Page) => page.getByRole('region', { name: 'Results' })
const today = (page: Page) => page.getByRole('region', { name: 'Pipeline today' })
const range = (page: Page, name: string) =>
  page.getByRole('radiogroup', { name: 'Date range' }).getByRole('radio', { name })

async function openDashboard(page: Page, address = '/') {
  await page.goto(address)
  await expect(rowsOf(page, FUNNEL)).toHaveCount(5)
}

/** The range's figures, as numbers. */
async function figuresOf(page: Page) {
  await expect(rowsOf(page, FUNNEL)).toHaveCount(5)
  const heading = results(page).getByRole('heading', { name: 'Revenue won', exact: true })
  const won = results(page).getByRole('listitem').filter({ hasText: /^\d+ won$/ })
  const funnel = await rowsOf(page, FUNNEL).evaluateAll((rows) =>
    rows.map((row) => Number(row.children[2].textContent)),
  )
  return {
    revenue: cents(await heading.locator('xpath=following-sibling::p[1]').innerText()),
    won: Number.parseInt(await won.innerText(), 10),
    funnel,
  }
}

test('E-28: the dashboard opens on the last 12 months', async ({ page }) => {
  await openDashboard(page)
  await expect(range(page, 'Last 12 months')).toBeChecked()
  await expect(page.getByText('Tuesday, December 15')).toBeVisible()
  await expect(results(page)).toContainText('from January to December 2026')

  for (const chart of [REVENUE, WON_LOST]) {
    await expect(rowsOf(page, chart)).toHaveCount(12)
    await expect(rowsOf(page, chart).first()).toContainText('Jan 2026')
    await expect(rowsOf(page, chart).last()).toContainText('Dec 2026')
  }
  // The charts draw what their tables say: a dot a month, and a bar for each month with deals.
  await expect(page.locator('.recharts-area-dot')).toHaveCount(12)
  const counts = await rowsOf(page, WON_LOST).evaluateAll((rows) =>
    rows.flatMap((row) => [...row.children].slice(1).map((cell) => Number(cell.textContent))),
  )
  await expect(page.locator('.recharts-bar-rectangle path')).toHaveCount(counts.filter((count) => count > 0).length)

  // The total is the sum of the months.
  const { revenue, won } = await figuresOf(page)
  const months = await rowsOf(page, REVENUE).getByRole('cell').allTextContents()
  expect(months.map(cents).reduce((sum, month) => sum + month, 0)).toBe(revenue)
  expect(counts.filter((_, index) => index % 2 === 0).reduce((sum, month) => sum + month, 0)).toBe(won)
  await expect(results(page).getByText(/^\d+%$/)).toBeVisible()
  await expect(results(page).getByText(/^[A-Z][a-z]{2} 2026$/, { exact: true }).first()).toBeVisible()
})

test('E-29: a deal won on the pipeline shows on the dashboard, with no refresh', async ({ page, api }) => {
  await openDashboard(page)
  const before = await figuresOf(page)

  const { name } = await api.deal({ value_cents: 123_456 })
  const sections = page.getByRole('navigation', { name: 'Sections' })
  await sections.getByRole('link', { name: 'Pipeline' }).click()
  await tabTo(page, cardOf(page, name))
  await page.keyboard.press('Space')
  for (let column = 0; column < 4; column++) await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Move to Won' }).click()
  await expect(page.getByText(`${name} won.`)).toBeVisible()

  await sections.getByRole('link', { name: 'Dashboard' }).click()
  await expect
    .poll(() => figuresOf(page))
    .toEqual({
      revenue: before.revenue + 123_456,
      won: before.won + 1,
      funnel: before.funnel.map((count) => count + 1),
    })
})

test('E-30: the range changes the results and the funnel, and stays in the address', async ({ page }) => {
  await openDashboard(page)
  const thisYear = await figuresOf(page)
  const openDeals = await today(page).innerText()

  await range(page, 'Last year').click()
  await expect(results(page)).toContainText('from January to December 2025')
  await expect(page).toHaveURL('/?range=last-year')
  expect(await figuresOf(page)).not.toEqual(thisYear)
  expect(await today(page).innerText()).toBe(openDeals)

  // Custom starts from the months on the screen.
  await range(page, 'Custom').click()
  await expect(page.getByLabel('First month')).toHaveValue('2025-01')
  await page.getByLabel('Last month').fill('2026-03')
  await page.getByLabel('First month').fill('2025-11')
  await expect(page).toHaveURL('/?from=2025-11&to=2026-03')
  await expect(results(page)).toContainText('from November 2025 to March 2026')
  await expect(rowsOf(page, REVENUE)).toHaveCount(5)
  await expect(page.getByText('Deals created Nov 2025 – Mar 2026, by the furthest stage they reached')).toBeVisible()
  expect(await today(page).innerText()).toBe(openDeals)

  // A range that ends before it starts is refused, and the last good one stays.
  await page.getByLabel('Last month').fill('2025-10')
  await expect(page.getByRole('alert')).toHaveText("The first month can't be after the last.")
  await expect(page).toHaveURL('/?from=2025-11&to=2026-03')
  await page.getByLabel('Last month').fill('')
  await page.getByLabel('Last month').blur()
  await expect(page.getByRole('alert')).toHaveText('Enter two months from 1900 to 2099.')

  await page.reload()
  await expect(range(page, 'Custom')).toBeChecked()
  await expect(page.getByLabel('First month')).toHaveValue('2025-11')
  await expect(rowsOf(page, REVENUE)).toHaveCount(5)

  await range(page, 'Last 12 months').click()
  await expect(page).toHaveURL('/')
  await expect.poll(() => figuresOf(page)).toEqual(thisYear)
})

test('E-31: a follow-up shows how far off it is, and goes when it is done', async ({ page, api, guard }) => {
  const contact = await api.contact()
  const [late, soon] = [unique('Send the quote'), unique('Call back')]
  await api.activity({ contact_id: contact.id, description: late, follow_up_date: '2026-12-10' })
  await api.activity({ contact_id: contact.id, description: soon, follow_up_date: '2026-12-18' })
  await openDashboard(page)

  const panel = page.getByRole('region', { name: 'Follow-ups' })
  const row = (description: string) => panel.getByRole('listitem').filter({ hasText: description })
  await expect(row(late)).toContainText('5 days overdue')
  await expect(row(late)).toContainText('Dec 10, 2026')
  await expect(row(soon)).toContainText('In 3 days')
  await expect(row(soon).getByRole('link', { name: contact.name })).toHaveAttribute('href', `/contacts/${contact.id}`)
  const all = await panel.getByRole('listitem').allInnerTexts()
  const firstAhead = all.findIndex((text) => !text.includes('overdue'))
  expect(all.slice(firstAhead).some((text) => text.includes('overdue'))).toBe(false)
  expect(all.findIndex((text) => text.includes(soon))).toBeGreaterThanOrEqual(firstAhead)

  // When it can't be saved, it comes back.
  guard.expect(/Failed to load resource/)
  await page.route('**/api/activities/*', (route) => route.fulfill({ status: 500, body: '{}' }))
  await row(soon).getByRole('checkbox').click()
  await expect(page.getByText("Couldn't save the follow-up. Try again.")).toBeVisible()
  await expect(row(soon)).toBeVisible()
  await page.unroute('**/api/activities/*')

  // With the keyboard, the focus goes on to the next one.
  const boxes = panel.getByRole('checkbox')
  const place = all.findIndex((text) => text.includes(late))
  const next = await boxes.nth(place + 1).getAttribute('aria-label')
  await tabTo(page, row(late).getByRole('checkbox'))
  await page.keyboard.press('Space')
  await expect(page.getByText('Follow-up done.')).toBeVisible()
  await expect(row(late)).toHaveCount(0)
  await expect(panel.getByRole('checkbox', { name: next!, exact: true })).toBeFocused()

  await page.reload()
  await expect(row(soon)).toBeVisible()
  await expect(row(late)).toHaveCount(0)
  await row(soon).getByRole('link').click()
  await expect(timeline(page).filter({ hasText: late }).getByRole('checkbox')).toBeChecked()
})

test('E-31: a follow-up logged on a record shows on the dashboard, with no refresh', async ({ page, api }) => {
  const contact = await api.contact()
  const description = unique('Send the brochure')
  const row = page.getByRole('region', { name: 'Follow-ups' }).getByRole('listitem').filter({ hasText: description })
  await openDashboard(page)
  await expect(row).toHaveCount(0)

  // Through the app's own links, so the page never loads again.
  const sections = page.getByRole('navigation', { name: 'Sections' })
  await sections.getByRole('link', { name: 'Contacts' }).click()
  await page.getByRole('searchbox').fill(contact.name)
  await page.getByRole('link', { name: contact.name }).click()
  await page.getByLabel('Description').fill(description)
  await page.getByLabel('Follow-up date').fill('2026-12-16')
  await page.getByRole('button', { name: 'Log activity' }).click()
  await expect(page.getByText('Activity logged.')).toBeVisible()

  await sections.getByRole('link', { name: 'Dashboard' }).click()
  await expect(row).toContainText('In 1 day')
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem').first()).toContainText(
    contact.name,
  )
})

test("E-32: the stage blocks match the board, and a stage change shows first in recent activity", async ({
  page,
  api,
}) => {
  const deal = await api.deal({ value_cents: 250_000 })
  await api.post(`/deals/${deal.id}/move`, { stage: 'proposal', index: 0 })

  await openDashboard(page)
  const recent = page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem')
  await expect(recent).toHaveCount(10)
  await expect(recent.first()).toContainText(deal.name)
  await expect(recent.first()).toContainText('New')
  await expect(recent.first()).toContainText('Proposal')
  await expect(recent.first().getByRole('link', { name: deal.name })).toHaveAttribute('href', `/deals/${deal.id}`)

  const figures = (text: string) => [...text.matchAll(/\$[\d,]+\.\d\d|\d+%|\d+ deals?/g)].map(([figure]) => figure)
  const blocks = new Map<string, string[]>()
  for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation']) {
    const block = today(page).getByRole('listitem').filter({ has: page.getByRole('heading', { name: stage }) })
    blocks.set(stage, figures((await block.textContent())!))
  }
  await today(page).getByRole('link', { name: 'Open the pipeline' }).click()
  await expect(cardOf(page, deal.name, 'Proposal')).toBeVisible()
  for (const [stage, shown] of blocks) {
    expect(shown, stage).toHaveLength(4)
    expect(figures((await columnOf(page, stage).locator('header').textContent())!), stage).toEqual(shown)
  }
})

test('E-33: the keyboard reaches the points and bars of the charts, and shows their figures', async ({ page }) => {
  await openDashboard(page)
  const { keyboard } = page
  const tip = (chart: string) => page.getByRole('region', { name: chart }).locator('.recharts-tooltip-wrapper')

  await tabTo(page, page.getByRole('application', { name: REVENUE }))
  await keyboard.press('ArrowRight')
  await expect(tip(REVENUE)).toContainText('February 2026')
  await expect(tip(REVENUE)).toContainText(await rowsOf(page, REVENUE).nth(1).getByRole('cell').innerText())

  await keyboard.press('Tab')
  await expect(page.getByRole('application', { name: WON_LOST })).toBeFocused()
  await keyboard.press('ArrowRight')
  await keyboard.press('ArrowRight')
  await expect(tip(WON_LOST)).toContainText('March 2026')

  for (const [index, stage] of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won'].entries()) {
    await tabTo(page, page.getByRole('img', { name: new RegExp(`^${stage}: `) }))
    const [value, deals] = await rowsOf(page, FUNNEL).nth(index).getByRole('cell').allTextContents()
    const bar = page.getByRole('tooltip')
    await expect(bar).toContainText(stage)
    await expect(bar).toContainText(value)
    await expect(bar).toContainText(deals)
  }

  // Also when getting there scrolls the page.
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.getByRole('img', { name: /^New: / }).focus()
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0)
  await expect(page.getByRole('tooltip')).toContainText('New')
  await keyboard.press('Escape')
  await expect(page.getByRole('tooltip')).toHaveCount(0)
})
