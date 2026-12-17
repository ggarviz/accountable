/** E-26 and E-27: the board with the keyboard alone (PIPE-5, PIPE-6, spec 5.7). */

import type { Page } from '@playwright/test'

import { cardNames, cardOf, columnOf, expect, openBoard, tabTo, test } from './fixtures'

/** What a screen reader hears. */
async function expectSaid(page: Page, sentence: string) {
  await expect(page.locator('[aria-live=assertive]').filter({ hasText: sentence })).toHaveText(sentence)
}

test('E-26: the keyboard alone moves a card, and each step is said', async ({ page, api }) => {
  const { name } = await api.deal()
  await openBoard(page)
  const { keyboard } = page
  const card = cardOf(page, name)
  const sizes = {
    new: (await cardNames(page, 'New')).length,
    qualified: (await cardNames(page, 'Qualified')).length,
    proposal: (await cardNames(page, 'Proposal')).length,
  }
  const hint = page.getByText(`Moving ${name}`)

  await tabTo(page, card)
  await expect(card).toHaveAccessibleDescription(/To move it, press Space/)
  await expect(hint).toBeHidden()

  await keyboard.press('Space')
  await expectSaid(page, `Picked up ${name}, in New, position 1 of ${sizes.new}.`)
  await expect(hint).toBeVisible()

  await keyboard.press('ArrowRight')
  await expectSaid(page, `${name} is over Qualified, position 1 of ${sizes.qualified + 1}.`)
  await keyboard.press('ArrowRight')
  await expectSaid(page, `${name} is over Proposal, position 1 of ${sizes.proposal + 1}.`)
  await keyboard.press('ArrowDown')
  await expectSaid(page, `${name} is over Proposal, position 2 of ${sizes.proposal + 1}.`)
  await expect(cardOf(page, name, 'Proposal')).toBeFocused()

  await keyboard.press('Space')
  await expectSaid(page, `Dropped ${name} in Proposal, position 2 of ${sizes.proposal + 1}.`)
  await expect(page.getByText(`${name} moved to Proposal.`)).toBeVisible()
  await expect(hint).toBeHidden()
  await expect(card).toBeFocused()

  await openBoard(page)
  expect((await cardNames(page, 'Proposal'))[1]).toBe(name)
})

test('E-26: a card goes through an empty column, and stays in sight in a long one', async ({ page, api }) => {
  const { name } = await api.deal()
  // As if every Qualified deal had gone.
  await page.route('**/api/deals', async (route) => {
    const deals: { stage: string }[] = await (await route.fetch()).json()
    await route.fulfill({ json: deals.filter(({ stage }) => stage !== 'qualified') })
  })
  await openBoard(page)
  const card = cardOf(page, name)
  await expect(columnOf(page, 'Qualified').getByText('No deals')).toBeVisible()

  await tabTo(page, card)
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowRight')
  await expectSaid(page, `${name} is over Qualified, position 1 of 1.`)
  await expect(cardOf(page, name, 'Qualified')).toBeInViewport()

  // To the bottom of Won, which is longer than the screen.
  for (const _ of ['Proposal', 'Negotiation', 'Won']) await page.keyboard.press('ArrowRight')
  const inWon = (await cardNames(page, 'Won')).length
  for (let place = 1; place < inWon; place++) await page.keyboard.press('ArrowDown')
  await expectSaid(page, `${name} is over Won, position ${inWon} of ${inWon}.`)
  await expect(cardOf(page, name, 'Won')).toBeInViewport({ ratio: 0.9 })
  await expect(card).toBeFocused()

  await page.keyboard.press('Escape')
  await expectSaid(page, `Move cancelled. ${name} is back in New.`)
  await expect(cardOf(page, name, 'New')).toBeFocused()
})

test('E-26: keys pressed right after Space are not lost', async ({ page, api }) => {
  const { name } = await api.deal()
  await openBoard(page)
  const card = cardOf(page, name)
  await card.focus()
  // With no time between them for anything but React, as on a busy computer.
  const pressAtOnce = (...codes: string[]) =>
    page.evaluate(async (codes) => {
      for (const code of codes) {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true }))
        for (let turn = 0; turn < 10; turn++) await Promise.resolve()
      }
    }, codes)

  await pressAtOnce('Space', 'ArrowRight', 'ArrowRight')
  await expectSaid(page, `${name} is over Proposal, position 1 of ${(await cardNames(page, 'Proposal')).length}.`)
  await page.keyboard.press('Escape')
  await expect(cardOf(page, name, 'New')).toBeFocused()

  await pressAtOnce('Space', 'ArrowRight', 'Escape')
  await expectSaid(page, `Move cancelled. ${name} is back in New.`)
  await pressAtOnce('Space', 'ArrowRight', 'Space')
  await expect(page.getByText(`${name} moved to Qualified.`)).toBeVisible()
  await expect(cardOf(page, name, 'Qualified')).toBeFocused()
})

test('E-27: Escape puts the card back, and Enter opens the deal', async ({ page, api }) => {
  const deal = await api.deal({ stage: 'proposal' })
  await openBoard(page)
  const { keyboard } = page
  const card = cardOf(page, deal.name)
  const before = await cardNames(page, 'Proposal')

  await tabTo(page, card)
  await keyboard.press('Space')
  await keyboard.press('ArrowRight')
  await keyboard.press('ArrowDown')
  await expect(cardOf(page, deal.name, 'Negotiation')).toBeVisible()

  // Neither opens the deal nor leaves the card behind.
  await keyboard.press('Enter')
  await keyboard.press('Tab')
  await expect(cardOf(page, deal.name, 'Negotiation')).toBeFocused()

  await keyboard.press('Escape')
  await expectSaid(page, `Move cancelled. ${deal.name} is back in Proposal.`)
  expect(await cardNames(page, 'Proposal')).toEqual(before)
  await expect(cardOf(page, deal.name, 'Proposal')).toBeFocused()

  // A click somewhere else cancels too, so the keys never move a card that was left.
  await keyboard.press('Space')
  await keyboard.press('ArrowLeft')
  await expect(cardOf(page, deal.name, 'Qualified')).toBeVisible()
  await page.getByRole('heading', { level: 1 }).click()
  await expectSaid(page, `Move cancelled. ${deal.name} is back in Proposal.`)

  await tabTo(page, card)
  await keyboard.press('Enter')
  await expect(page).toHaveURL(`/deals/${deal.id}`)
  await expect(page.getByRole('button', { name: 'Proposal, the current stage' })).toBeVisible()
})

test('E-27: dropping a card in Won opens its dialog on Cancel', async ({ page, api }) => {
  const { name } = await api.deal({ stage: 'negotiation' })
  await openBoard(page)
  const { keyboard } = page
  const card = cardOf(page, name)
  const dialog = page.getByRole('alertdialog', { name: `Move ${name} to Won?` })

  await tabTo(page, card)
  await keyboard.press('Space')
  await keyboard.press('ArrowRight')
  await keyboard.press('Space')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()

  // Cancel puts the card back, with the focus on it
  await keyboard.press('Enter')
  await expect(dialog).toBeHidden()
  await expect(cardOf(page, name, 'Negotiation')).toBeFocused()
  await expectSaid(page, `Move cancelled. ${name} is back in Negotiation.`)

  // Confirmed
  await keyboard.press('Space')
  await keyboard.press('ArrowRight')
  await keyboard.press('Space')
  await expect(dialog.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await keyboard.press('Tab')
  await keyboard.press('Enter')
  await expect(page.getByText(`${name} won.`)).toBeVisible()
  await expect(cardOf(page, name, 'Won')).toBeFocused()
  await expectSaid(page, `Dropped ${name} in Won, position 1 of ${(await cardNames(page, 'Won')).length}.`)
})

test('E-27: reopening a deal opens its dialog on the close date', async ({ page, api }) => {
  const { name } = await api.deal({ stage: 'won', close_date: '2026-12-01' })
  await openBoard(page)
  const { keyboard } = page
  const card = cardOf(page, name)
  const dialog = page.getByRole('dialog', { name: `Reopen ${name}` })

  await tabTo(page, card)
  await keyboard.press('Space')
  await keyboard.press('ArrowLeft')
  await keyboard.press('Space')
  await expect(dialog.getByLabel('Close date')).toBeFocused()
  await expect(dialog.getByLabel('Close date')).toHaveValue('2027-01-14')

  await keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(cardOf(page, name, 'Won')).toBeFocused()

  await keyboard.press('Space')
  await keyboard.press('ArrowLeft')
  await keyboard.press('Space')
  await expect(dialog.getByLabel('Close date')).toBeFocused()
  await keyboard.press('Enter')
  await expect(page.getByText(`${name} moved to Negotiation.`)).toBeVisible()
  await expect(cardOf(page, name, 'Negotiation')).toBeFocused()
  await expect(card).toContainText('Jan 14, 2027')
  await expect(card).toContainText('75%')
})

test('E-43: coming back to the board puts the focus on the card that was opened', async ({ page, api }) => {
  const { id, name } = await api.deal({ stage: 'proposal' })
  await openBoard(page)
  const { keyboard } = page
  const pipeline = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Pipeline' })
  const opened = async () => {
    await expect(page).toHaveURL(`/deals/${id}`)
    await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  }
  const expectFocus = async (stage: string) => {
    const card = cardOf(page, name, stage)
    await expect(card).toBeFocused()
    await expect(card).toBeInViewport({ ratio: 0.9 })
    // The ring shows, also when the mouse opened the deal.
    await expect(card).toHaveCSS('outline-style', 'solid')
  }

  // Opened with the keyboard, and back with the browser
  await tabTo(page, cardOf(page, name))
  await keyboard.press('Enter')
  await opened()
  await page.goBack()
  await expectFocus('Proposal')

  // With the mouse, and back with the browser or with the top bar
  await cardOf(page, name).click()
  await opened()
  await page.goBack()
  await expectFocus('Proposal')
  await cardOf(page, name).click()
  await opened()
  await pipeline.click()
  await expectFocus('Proposal')

  // Moved on its page, so that its card changes column once the deals load again
  await keyboard.press('Enter')
  await opened()
  await page.getByRole('button', { name: 'Move to Negotiation' }).click()
  await expect(page.getByRole('button', { name: 'Negotiation, the current stage' })).toBeVisible()
  const { promise: held, resolve: reply } = Promise.withResolvers<void>()
  await page.route('**/api/deals', async (route) => {
    await held
    await route.continue()
  })
  await page.goBack()
  await expectFocus('Proposal')
  reply()
  await expectFocus('Negotiation')

  // Only straight from the deal's page. Through another page, the focus stays on the link.
  const throughDeals = async () => {
    await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Deals' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Deals' })).toBeVisible()
    await pipeline.click()
    await expect(cardOf(page, name, 'Negotiation')).toBeVisible()
    await expect(pipeline).toBeFocused()
  }
  await throughDeals()
  await cardOf(page, name, 'Negotiation').click()
  await opened()
  await throughDeals()

  // Nor after opening the deal in another tab
  const [tab] = await Promise.all([
    page.context().waitForEvent('page'),
    cardOf(page, name, 'Negotiation').click({ modifiers: ['ControlOrMeta'] }),
  ])
  await tab.close()
  await expect(page).toHaveURL('/pipeline')
  await throughDeals()
})

test('E-43: the card that was opened is brought back into sight in a long column', async ({ page, api }) => {
  const last = (await api.get<{ stage: string; position: number; name: string }[]>('/deals'))
    .filter(({ stage }) => stage === 'won')
    .sort((a, b) => b.position - a.position)[0].name
  await openBoard(page)
  await cardOf(page, last).click()
  await expect(page.getByRole('heading', { level: 1, name: last })).toBeVisible()
  await page.goBack()
  await expect(cardOf(page, last, 'Won')).toBeFocused()
  await expect(cardOf(page, last, 'Won')).toBeInViewport({ ratio: 0.9 })
})

test("E-43: the link back to the pipeline comes first on a deal's page", async ({ page, api }) => {
  const { id, name } = await api.deal({ stage: 'qualified' })
  const { keyboard } = page
  const back = page.getByRole('link', { name: 'Back to pipeline' })

  await openBoard(page)
  await tabTo(page, cardOf(page, name))
  await keyboard.press('Enter')
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
  await keyboard.press('Tab')
  await expect(back).toBeFocused()
  await keyboard.press('Enter')
  await expect(page).toHaveURL('/pipeline')
  await expect(cardOf(page, name, 'Qualified')).toBeFocused()

  // Also for a deal that wasn't opened from the board, and with the top bar's link
  const card = cardOf(page, name, 'Qualified')
  const pipeline = page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Pipeline' })
  await page.goto(`/deals/${id}`)
  await back.click()
  await expect(card).toBeFocused()
  await page.goto(`/deals/${id}`)
  await pipeline.click()
  await expect(card).toBeFocused()

  // Forgotten when the pipeline is left before the board shows
  await page.goto(`/deals/${id}`)
  const { promise: held, resolve: reply } = Promise.withResolvers<void>()
  await page.route('**/api/deals', async (route) => {
    await held
    await route.continue()
  })
  await back.click()
  await expect(page.locator('[aria-busy=true]')).toBeVisible()
  await page.getByRole('navigation', { name: 'Sections' }).getByRole('link', { name: 'Deals' }).click()
  reply()
  await expect(page.getByRole('heading', { level: 1, name: 'Deals' })).toBeVisible()
  await pipeline.click()
  await expect(card).toBeVisible()
  await expect(pipeline).toBeFocused()
})
