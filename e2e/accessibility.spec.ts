/** E-34 to E-37. Each phase adds the pages it builds. */

import { AxeBuilder } from '@axe-core/playwright'
import type { Page } from '@playwright/test'

import { cardOf, closeDeal, columnOf, expect, openBoard, rowOf, tabTo, test, timeline, unique } from './fixtures'

const RECORDS = ['/organizations/1', '/contacts/1', '/deals/1']
const PAGES = ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/nowhere', ...RECORDS]
const CUSTOM_RANGE = '/?from=2025-03&to=2026-12'
const TABLES = ['/organizations', '/contacts', '/deals']

async function checkWithAxe(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(violations.map(({ id, nodes }) => ({ id, where: nodes.map(({ html }) => html) }))).toEqual([])
}

async function open(page: Page, address: string) {
  if (address === '/pipeline') return openBoard(page)
  await page.goto(address)
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  if (address.startsWith('/?') || address === '/') {
    await expect(page.getByRole('region', { name: 'Recent activity' })).toBeVisible()
  }
  if (TABLES.includes(address)) await expect(page.getByRole('rowheader').first()).toBeVisible()
  if (RECORDS.includes(address)) await expect(timeline(page).first()).toBeVisible()
}

test.describe('E-34: axe finds no WCAG AA problems, contrast included', () => {
  // So that axe never measures a color halfway through a fade.
  test.use({ contextOptions: { reducedMotion: 'reduce' } })

  for (const address of PAGES) {
    test(`on ${address}`, async ({ page }) => {
      await open(page, address)
      await checkWithAxe(page)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
    })
  }

  test("on the dashboard's custom range, with its message and its tooltips", async ({ page }) => {
    await open(page, CUSTOM_RANGE)
    await page.getByLabel('Last month').fill('2025-01')
    await expect(page.getByRole('alert')).toBeVisible()
    await page.getByRole('application', { name: 'Revenue won by month' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByText('April 2025')).toBeVisible()
    await checkWithAxe(page)

    await page.getByRole('img', { name: /^Proposal: / }).focus()
    await expect(page.getByRole('tooltip')).toBeVisible()
    await checkWithAxe(page)
  })

  test('on the dashboard with nothing in it', async ({ page }) => {
    await page.route('**/api/dashboard*', async (route) => {
      const reply = await route.fetch()
      const body = await reply.json()
      const none = { count: 0, value_cents: 0, expected_cents: 0, share_percent: 0, share_from_previous_percent: null }
      const nothing = { win_rate_percent: null, average_won_cents: null, best_month: null }
      await route.fulfill({
        json: {
          ...body,
          results: { revenue_won_cents: 0, deals_won: 0, deals_lost: 0, ...nothing },
          months: body.months.map(({ month }: { month: string }) => ({ month, revenue_won_cents: 0, won: 0, lost: 0 })),
          open: { ...none, stages: body.open.stages.map(({ stage }: { stage: string }) => ({ stage, ...none })) },
          funnel: body.funnel.map(({ stage }: { stage: string }) => ({ stage, ...none })),
          follow_ups: [],
          recent: [],
        },
      })
    })
    await open(page, '/')
    await expect(page.getByText('None yet')).toHaveCount(3)
    await expect(page.getByText('Nothing to follow up.')).toBeVisible()
    await checkWithAxe(page)
  })

  test('on a table row under the pointer', async ({ page }) => {
    await open(page, '/deals')
    // A late deal, for its link and its date in Raspberry ink.
    await rowOf(page, 'Loyalty program').hover()
    await checkWithAxe(page)
  })

  test('on an open form with errors, its lists, and a message', async ({ page }) => {
    await open(page, '/deals')
    await page.getByRole('button', { name: 'New deal' }).click()
    const form = page.getByRole('dialog', { name: 'New deal' })
    await form.getByRole('button', { name: 'Save' }).click()
    await expect(form.getByText('Enter a name.')).toBeVisible()
    await checkWithAxe(page)

    await form.getByRole('combobox', { name: 'Main contact' }).click()
    await expect(page.getByRole('option', { name: 'Maria Chen' })).toBeVisible()
    await checkWithAxe(page)
    await page.keyboard.press('Escape')

    await form.getByRole('combobox', { name: 'Stage' }).click()
    await expect(page.getByRole('option', { name: 'Won' })).toBeVisible()
    await checkWithAxe(page)
    await page.keyboard.press('Escape')

    await form.getByLabel('Name').fill(unique('Axe deal'))
    await form.getByLabel('Value').fill('10')
    await form.getByRole('button', { name: 'Save' }).click()
    await expect(page.getByText('Deal saved.')).toBeVisible()
    await checkWithAxe(page)
  })

  test('on a late deal with an overdue follow-up, its menu and its dialogs', async ({ page, api }) => {
    const { id } = await api.deal({ stage: 'negotiation', close_date: '2026-12-01' })
    await api.activity({ deal_id: id, follow_up_date: '2026-12-10' })
    await api.activity({ deal_id: id, type: 'email', follow_up_date: '2026-12-10', follow_up_done: true })
    await page.goto(`/deals/${id}`)
    await expect(timeline(page).getByText('Overdue')).toBeVisible()
    await page.getByRole('button', { name: 'Delete', exact: true }).hover()
    await checkWithAxe(page)

    await page.getByRole('button', { name: 'Log activity' }).click()
    await expect(page.getByText('Enter a description.')).toBeVisible()
    await checkWithAxe(page)

    await page.getByRole('button', { name: /^Note of .* edit or delete$/ }).click()
    await page.getByRole('menuitem', { name: 'Delete' }).hover()
    await checkWithAxe(page)
    await page.keyboard.press('Escape')

    // Each stage filled in, with the dialogs that close and reopen a deal
    for (const stage of ['New', 'Qualified', 'Proposal']) {
      await page.getByRole('button', { name: `Move to ${stage}` }).click()
      await expect(page.getByRole('button', { name: `${stage}, the current stage` })).toBeVisible()
      await checkWithAxe(page)
    }
    await page.getByRole('button', { name: 'Move to Won' }).click()
    await expect(page.getByRole('alertdialog')).toBeVisible()
    await checkWithAxe(page)
    await page.keyboard.press('Escape')
    for (const stage of ['Lost', 'Won'] as const) {
      await closeDeal(page, stage)
      await checkWithAxe(page)
    }
    await page.getByRole('button', { name: 'Move to Proposal' }).click()
    await expect(page.getByRole('dialog', { name: /^Reopen / })).toBeVisible()
    await checkWithAxe(page)
  })

  test("on a record that doesn't exist", async ({ page, guard }) => {
    guard.expect(/Failed to load resource.*404/)
    await open(page, '/contacts/999999')
    await checkWithAxe(page)
  })

  test('on the board, while a card moves with the keyboard and the pointer', async ({ page, api }) => {
    // Late, so that its red text is checked on the lifted card.
    const { name } = await api.deal({ close_date: '2026-12-01' })
    await openBoard(page)
    const card = cardOf(page, name)
    await card.focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowRight')
    await expect(page.getByText(`Moving ${name}`)).toBeVisible()
    await checkWithAxe(page)
    await page.keyboard.press('Escape')
    await expect(page.getByText(`Moving ${name}`)).toBeHidden()

    await card.hover()
    await page.mouse.down()
    const proposal = (await columnOf(page, 'Proposal').boundingBox())!
    await page.mouse.move(proposal.x + proposal.width / 2, proposal.y + 300, { steps: 8 })
    await expect(cardOf(page, name, 'Proposal')).toBeAttached()
    await checkWithAxe(page)
    await page.keyboard.press('Escape')
    await page.mouse.up()
  })

  test('on an open delete dialog', async ({ page }) => {
    await open(page, '/organizations')
    await page.getByRole('button', { name: 'Delete Brightline Logistics' }).click()
    await expect(page.getByRole('alertdialog').getByText('will stay')).toBeVisible()
    await checkWithAxe(page)
  })
})

test('E-35: a deal can be added, edited and deleted with the keyboard alone', async ({ page }) => {
  const name = unique('Keyboard deal')
  const { keyboard } = page
  await open(page, '/deals')

  // Escape closes a dialog, and the focus goes back to the button that opened it.
  const newDeal = page.getByRole('button', { name: 'New deal' })
  await tabTo(page, newDeal)
  await keyboard.press('Enter')
  const form = page.getByRole('dialog', { name: 'New deal' })
  await expect(form.getByLabel('Name')).toBeFocused()
  await keyboard.press('Escape')
  await expect(form).toBeHidden()
  await expect(newDeal).toBeFocused()

  // Add
  await keyboard.press('Enter')
  await expect(form.getByLabel('Name')).toBeFocused()
  await keyboard.type(name)
  await tabTo(page, form.getByRole('combobox', { name: 'Organization' }))
  await keyboard.press('Enter')
  await expect(page.getByPlaceholder('Search organizations')).toBeFocused()
  await keyboard.type('copper')
  await expect(page.getByRole('option')).toHaveText(['Copperleaf Hotels'])
  await keyboard.press('Enter')
  await expect(form.getByRole('combobox', { name: 'Organization' })).toHaveText('Copperleaf Hotels')
  await expect(form.getByRole('combobox', { name: 'Organization' })).toBeFocused()

  await tabTo(page, form.getByRole('combobox', { name: 'Stage' }))
  await keyboard.press('Enter')
  await expect(page.getByRole('option', { name: 'New' })).toBeFocused()
  await keyboard.press('ArrowDown')
  await expect(page.getByRole('option', { name: 'Qualified' })).toBeFocused()
  await keyboard.press('Enter')
  await expect(form.getByRole('combobox', { name: 'Stage' })).toHaveText('Qualified')
  await tabTo(page, form.getByLabel('Value'))
  await keyboard.type('2500')
  // The focus stays inside the dialog.
  for (let presses = 0; presses < 15; presses++) {
    await keyboard.press('Tab')
    expect(await form.evaluate((dialog) => dialog.contains(document.activeElement))).toBe(true)
  }
  await tabTo(page, form.getByRole('button', { name: 'Save' }))
  await keyboard.press('Enter')
  await expect(form).toBeHidden()
  await expect(rowOf(page, name)).toContainText('Qualified')

  // Edit
  const editButton = page.getByRole('button', { name: `Edit ${name}` })
  await tabTo(page, editButton)
  await keyboard.press('Enter')
  const edit = page.getByRole('dialog', { name: 'Edit deal' })
  await tabTo(page, edit.getByLabel('Value'))
  await keyboard.press('Control+A')
  await keyboard.type('3000')
  await keyboard.press('Enter')
  await expect(edit).toBeHidden()
  await expect(rowOf(page, name)).toContainText('$3,000.00')
  await expect(editButton).toBeFocused()

  // Delete: the dialog opens on Cancel
  const deleteButton = page.getByRole('button', { name: `Delete ${name}` })
  await tabTo(page, deleteButton)
  await keyboard.press('Enter')
  const dialog = page.getByRole('alertdialog')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(deleteButton).toBeFocused()

  await keyboard.press('Enter')
  const confirm = dialog.getByRole('button', { name: 'Delete deal' })
  await expect(confirm).toBeEnabled()
  await tabTo(page, confirm)
  await keyboard.press('Enter')
  await expect(rowOf(page, name)).toHaveCount(0)
  // Its button went with it, so the focus is on the main area rather than lost.
  await expect(page.locator('main')).toBeFocused()
})

test('E-35: an activity can be logged and edited, and a deal moved, with the keyboard alone', async ({ page, api }) => {
  const contact = await api.contact()
  const deal = await api.deal({ stage: 'proposal', main_contact_id: contact.id })
  const { keyboard } = page
  await page.goto(`/deals/${deal.id}`)

  // Log a call, with a follow-up date
  await tabTo(page, page.getByRole('radio', { name: 'Note' }))
  // Held for a moment, as a finger does: let go at once, the choice moves but isn't made.
  await keyboard.press('ArrowRight', { delay: 50 })
  await expect(page.getByRole('radio', { name: 'Call' })).toBeChecked()
  await keyboard.press('Tab')
  await expect(page.getByLabel('Description')).toBeFocused()
  await keyboard.type('Agreed the scope')
  await tabTo(page, page.getByLabel('Follow-up date'))
  // The order of the parts is the computer's own, so a date that reads the same both ways.
  await keyboard.type('01012027')
  const logButton = page.getByRole('button', { name: 'Log activity' })
  await tabTo(page, logButton)
  await keyboard.press('Enter')
  await expect(timeline(page).first()).toContainText('Follow up by Jan 1, 2027')
  await expect(logButton).toBeFocused()

  // Tick Done
  const done = timeline(page).first().getByRole('checkbox')
  await tabTo(page, done)
  await keyboard.press('Space')
  await expect(done).toBeChecked()
  await expect(done).toBeFocused()

  // Edit it from its menu: Escape closes the dialog, and the focus goes back to the menu's button
  const menu = timeline(page).first().getByRole('button', { name: /edit or delete$/ })
  const edit = page.getByRole('dialog', { name: 'Edit activity' })
  await tabTo(page, menu)
  await keyboard.press('Enter')
  await expect(page.getByRole('menuitem', { name: 'Edit' })).toBeFocused()
  await keyboard.press('Enter')
  await expect(edit.getByRole('radio', { name: 'Call' })).toBeFocused()
  await keyboard.press('Escape')
  await expect(edit).toBeHidden()
  await expect(menu).toBeFocused()

  // Move the deal to Won, then back to Negotiation, with the stage bar
  const won = page.getByRole('button', { name: 'Move to Won' })
  const confirm = page.getByRole('alertdialog', { name: `Move ${deal.name} to Won?` })
  await tabTo(page, won)
  await keyboard.press('Enter')
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await keyboard.press('Escape')
  await expect(confirm).toBeHidden()
  await expect(won).toBeFocused()
  await keyboard.press('Enter')
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await keyboard.press('Tab')
  await keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Won, the current stage' })).toBeFocused()
  const negotiation = page.getByRole('button', { name: 'Move to Negotiation' })
  await tabTo(page, negotiation)
  await keyboard.press('Enter')
  const reopen = page.getByRole('dialog', { name: `Reopen ${deal.name}` })
  await expect(reopen.getByLabel('Close date')).toBeFocused()
  await keyboard.press('Escape')
  await expect(reopen).toBeHidden()
  await expect(negotiation).toBeFocused()
  await keyboard.press('Enter')
  await expect(reopen.getByLabel('Close date')).toBeFocused()
  await keyboard.press('Enter')
  await expect(page.getByRole('button', { name: 'Negotiation, the current stage' })).toBeFocused()
  await expect(timeline(page).first()).toContainText('Moved from Won to Negotiation')
})

test('E-36: at 1024 px wide, no page scrolls sideways except the board', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  for (const address of [...PAGES, CUSTOM_RANGE, '/deals?filter=all']) {
    await open(page, address)
    await page.waitForLoadState('networkidle')
    const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(extra, address).toBe(0)
  }

  await openBoard(page)
  const lost = columnOf(page, 'Lost')
  await expect(lost).not.toBeInViewport({ ratio: 0.5 })
  await lost.getByRole('button', { name: 'Add deal to Lost' }).focus()
  await expect(lost.getByRole('heading', { name: 'Lost' })).toBeInViewport()
})

test.describe('E-37: animations', () => {
  async function animationOfDialog(page: Page) {
    await open(page, '/organizations')
    await page.getByRole('button', { name: 'New organization' }).click()
    return page.getByRole('dialog').evaluate((dialog) => getComputedStyle(dialog).animationName)
  }

  /** Drops a card in another column. Returns how many animations a script started. */
  async function animationsOfDrop(page: Page, name: string) {
    await page.addInitScript(() => {
      const { animate } = Element.prototype
      Element.prototype.animate = function (...options) {
        document.documentElement.dataset.animated = String(Number(document.documentElement.dataset.animated ?? 0) + 1)
        return animate.apply(this, options)
      }
    })
    await openBoard(page)
    await cardOf(page, name).hover()
    await page.mouse.down()
    const qualified = (await columnOf(page, 'Qualified').boundingBox())!
    await page.mouse.move(qualified.x + qualified.width / 2, qualified.y + 300, { steps: 8 })
    await expect(cardOf(page, name, 'Qualified')).toBeAttached()
    const sliding = await page.evaluate(() => document.getAnimations().length)
    await page.mouse.up()
    await expect(cardOf(page, name, 'Qualified')).toContainText('25%')
    const dropping = Number((await page.locator('html').getAttribute('data-animated')) ?? 0)
    return { sliding, dropping }
  }

  /** Opens the dashboard. Returns how many heights the first bar of its charts went through. */
  async function heightsOfBar(page: Page) {
    await page.addInitScript(() => {
      const heights = new Set<string>()
      Object.assign(window, { heights })
      const watch = () => {
        const bar = document.querySelector('.recharts-bar-rectangle path')
        if (bar) heights.add((bar as SVGPathElement).getBBox().height.toFixed(1))
        requestAnimationFrame(watch)
      }
      watch()
    })
    await open(page, '/')
    await expect(page.locator('.recharts-bar-rectangle path').first()).toBeVisible()
    await page.waitForTimeout(600)
    return page.evaluate(() => (window as unknown as { heights: Set<string> }).heights.size)
  }

  test('the charts draw themselves', async ({ page }) => {
    expect(await heightsOfBar(page)).toBeGreaterThan(1)
  })

  test('a dialog fades in', async ({ page }) => {
    expect(await animationOfDialog(page)).not.toBe('none')
  })

  test('a card settles after a drop', async ({ page, api }) => {
    const { dropping } = await animationsOfDrop(page, (await api.deal()).name)
    expect(dropping).toBeGreaterThan(0)
  })

  test.describe('when the computer asks for reduced motion', () => {
    test.use({ contextOptions: { reducedMotion: 'reduce' } })

    test('nothing animates', async ({ page }) => {
      expect(await animationOfDialog(page)).toBe('none')
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0)
      const moving = await page.evaluate(
        () => [...document.querySelectorAll('*')].filter((element) => getComputedStyle(element).transitionProperty !== 'none').length,
      )
      expect(moving).toBe(0)
    })

    test('the charts are there at once', async ({ page }) => {
      expect(await heightsOfBar(page)).toBe(1)
    })

    test('a card moves at once', async ({ page, api }) => {
      expect(await animationsOfDrop(page, (await api.deal()).name)).toEqual({ sliding: 0, dropping: 0 })
    })
  })
})
