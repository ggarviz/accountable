import { connect } from 'node:net'
import { networkInterfaces } from 'node:os'

import { cardOf, expect, rowNames, test } from './fixtures'

test('E-1: the app opens on the dashboard, and every section shows sample data', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
  await expect(page).toHaveTitle('Dashboard – Accountable')
  // Every panel has its figures.
  for (const [panel, text] of [
    ['Results', 'Best month'],
    ['Pipeline today', 'Negotiation'],
    ['Funnel', 'Qualified'],
    ['Follow-ups', 'overdue'],
  ]) {
    await expect(page.getByRole('region', { name: panel })).toContainText(text)
  }
  await expect(page.getByText('None yet')).toHaveCount(0)
  // Not which ones: other tests' changes are more recent than the sample data's.
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(10)

  const sections = page.getByRole('navigation', { name: 'Sections' })
  await expect(sections.getByRole('link')).toHaveText(['Dashboard', 'Organizations', 'Contacts', 'Deals', 'Pipeline'])

  for (const [section, record] of [
    ['Organizations', 'Brightline Logistics'],
    ['Contacts', 'Maria Chen'],
    ['Deals', 'Website redesign'],
  ]) {
    await sections.getByRole('link', { name: section }).click()
    await expect(page.getByRole('heading', { level: 1, name: section })).toBeVisible()
    await expect(page).toHaveTitle(`${section} – Accountable`)
    await expect(sections.getByRole('link', { name: section })).toHaveAttribute('aria-current', 'page')
    expect(await rowNames(page)).toContain(record)
  }

  await sections.getByRole('link', { name: 'Pipeline' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Pipeline' })).toBeVisible()
  await expect(page).toHaveTitle('Pipeline – Accountable')
  await expect(sections.getByRole('link', { name: 'Pipeline' })).toHaveAttribute('aria-current', 'page')
  await expect(cardOf(page, 'Website redesign', 'Proposal')).toContainText('Brightline Logistics')
})

test('E-2: an unknown address says so, and the skip link comes first', async ({ page }) => {
  await page.goto('/nowhere')
  await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible()

  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Skip to content' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  await expect(page.locator('main')).toBeFocused()

  await page.getByRole('link', { name: 'Go to the dashboard' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible()
})

test("E-3: a banner says when the server can't be reached, and goes once it can", async ({ page, guard }) => {
  guard.expect(/Failed to load resource/)
  const banner = page.getByText("Can't reach Accountable's server. Check that it's running.")

  await page.route('**/api/**', (route) => route.abort())
  await page.goto('/deals')
  await expect(banner).toBeVisible()

  await page.unroute('**/api/**')
  await expect(banner).toBeHidden()
  expect(await rowNames(page)).toContain('Website redesign')
})

test("E-42: other computers on the network can't reach the app", async () => {
  const answers = (host: string, port: number) =>
    new Promise<boolean>((resolve) => {
      const socket = connect({ host, port, timeout: 1000 })
      const finish = (answered: boolean) => {
        socket.destroy()
        resolve(answered)
      }
      socket.once('connect', () => finish(true))
      socket.once('timeout', () => finish(false))
      socket.once('error', () => finish(false))
    })
  // This computer's addresses on its networks, which is how another computer would reach it.
  const addresses = Object.values(networkInterfaces())
    .flatMap((addresses) => addresses ?? [])
    .filter(({ internal, family }) => !internal && family === 'IPv4')
    .map(({ address }) => address)

  for (const [server, port] of [
    ['frontend', 5174],
    ['backend', 8001],
  ] as const) {
    expect(await answers('127.0.0.1', port), `the ${server} on this computer`).toBe(true)
    for (const address of addresses) {
      expect(await answers(address, port), `the ${server} at ${address}`).toBe(false)
    }
  }
})
