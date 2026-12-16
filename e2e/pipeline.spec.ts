/** E-18 to E-25 and E-39: the board with the pointer (PIPE-1 to PIPE-7). */

import type { Locator, Page } from '@playwright/test'

import { cardNames, cardOf, columnOf, expect, openBoard, pick, rowNames, rowOf, test, unique } from './fixtures'

const STAGES = ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']

/** Holds a card and takes it to the middle of something, or a little above or below that. */
async function dragOver(page: Page, card: Locator, target: Locator, below = 0) {
  await card.scrollIntoViewIfNeeded()
  await card.hover()
  await page.mouse.down()
  // Twice, as a person would: the cards slide to make room, which can move the target.
  for (const steps of [12, 3]) {
    const box = (await target.boundingBox())!
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 + below, { steps })
    await page.getByRole('main').evaluate((main) =>
      Promise.allSettled(main.getAnimations({ subtree: true }).map(({ finished }) => finished)),
    )
  }
}

/** Drags a card to the top of a column: onto its header. */
async function dragToColumn(page: Page, name: string, stage: string) {
  await dragOver(page, cardOf(page, name), columnOf(page, stage).getByRole('heading', { level: 2 }))
  await expect(cardOf(page, name, stage)).toBeAttached()
  await page.mouse.up()
}

/** The figures in a column's header: deals, value and expected revenue. */
async function figuresOf(page: Page, stage: string) {
  const header = columnOf(page, stage).locator('header')
  const [value, expected] = (await header.innerText()).match(/\$[\d,.]+/g)!.map(cents)
  return { count: Number.parseInt(await header.getByText(/deals?$/).innerText(), 10), value, expected }
}

/** The figures in the board's header. */
async function boardFigures(page: Page) {
  const figure = (label: string) => page.getByRole('term').filter({ hasText: label }).locator('xpath=../dd').innerText()
  return {
    value: cents(await figure('Open value')),
    expected: cents(await figure('Expected revenue')),
    count: Number(await figure('Open deals')),
  }
}

function cents(amount: string): number {
  return Math.round(Number(amount.replace(/[$,]/g, '')) * 100)
}

test('E-39: the board has six columns, with every deal of the deals table', async ({ page }) => {
  await openBoard(page)
  await expect(page).toHaveTitle('Pipeline – Accountable')
  await expect(page.getByRole('heading', { level: 2 })).toHaveText(STAGES)
  const onBoard = new Map<string, number>()
  for (const stage of STAGES) onBoard.set(stage, (await cardNames(page, stage)).length)

  for (const stage of STAGES) {
    await page.goto(`/deals?filter=${stage.toLowerCase()}`)
    await rowNames(page)
    await expect(page.getByText(new RegExp(`^${onBoard.get(stage)} deals?$`)), stage).toBeVisible()
  }
})

test('E-18: a card dragged to another column changes its stage and probability', async ({ page, api }) => {
  const { name } = await api.deal({ value_cents: 1_000_000 })
  await openBoard(page)
  await expect(cardOf(page, name, 'New')).toContainText('10%')

  await dragToColumn(page, name, 'Negotiation')

  await expect(cardOf(page, name, 'Negotiation')).toContainText('75%')
  await expect(cardOf(page, name, 'New')).toHaveCount(0)
  await expect(page.getByText(`${name} moved to Negotiation.`)).toBeVisible()

  await page.getByRole('navigation').getByRole('link', { name: 'Deals' }).click()
  const row = rowOf(page, name)
  await expect(row).toContainText('Negotiation')
  await expect(row).toContainText('75%')
  await expect(row).toContainText('$7,500.00')
})

test("E-19: the totals change as soon as a card drops, before the server's reply", async ({ page, api }) => {
  const { name } = await api.deal({ value_cents: 1_000_000 })
  await openBoard(page)
  const before = { board: await boardFigures(page), new: await figuresOf(page, 'New'), proposal: await figuresOf(page, 'Proposal') }

  let reply = () => {}
  const held = new Promise<void>((resolve) => (reply = resolve))
  await page.route('**/move', async (route) => {
    await held
    await route.continue()
  })
  await dragToColumn(page, name, 'Proposal')

  const after = {
    board: { ...before.board, expected: before.board.expected + 400_000 },
    new: { count: before.new.count - 1, value: before.new.value - 1_000_000, expected: before.new.expected - 100_000 },
    proposal: {
      count: before.proposal.count + 1,
      value: before.proposal.value + 1_000_000,
      expected: before.proposal.expected + 500_000,
    },
  }
  const expectFigures = async () => {
    expect(await boardFigures(page)).toEqual(after.board)
    expect(await figuresOf(page, 'New')).toEqual(after.new)
    expect(await figuresOf(page, 'Proposal')).toEqual(after.proposal)
    const share = Math.round((after.proposal.value / after.board.value) * 100)
    await expect(columnOf(page, 'Proposal').getByText(`${share}% of open value`)).toBeVisible()
  }
  await expectFigures()
  await expect(page.getByText(`${name} moved to Proposal.`)).toBeHidden()

  // The server agrees
  const loaded = page.waitForResponse('**/api/deals')
  reply()
  await loaded
  await expect(page.getByText(`${name} moved to Proposal.`)).toBeVisible()
  await expectFigures()
})

test('E-20: a card dragged to Won asks first, then closes today and makes a customer', async ({ page, api }) => {
  const contact = await api.contact({ status: 'lead' })
  const { name } = await api.deal({ stage: 'negotiation', main_contact_id: contact.id })
  await openBoard(page)
  const before = await cardNames(page, 'Negotiation')
  const figures = await boardFigures(page)
  const shown = await page.locator('dd').allInnerTexts()
  const dialog = page.getByRole('alertdialog', { name: `Move ${name} to Won?` })

  await dragToColumn(page, name, 'Won')
  await expect(dialog).toContainText(`Its close date will be today, and ${contact.name} will become a customer.`)
  // Nothing has changed yet
  expect(await page.locator('dd').allInnerTexts()).toEqual(shown)
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  expect(await cardNames(page, 'Negotiation')).toEqual(before)
  expect(await boardFigures(page)).toEqual(figures)

  await dragToColumn(page, name, 'Won')
  await dialog.getByRole('button', { name: 'Move to Won' }).click()
  await expect(page.getByText(`${name} won. ${contact.name} is now a customer.`)).toBeVisible()
  await expect(cardOf(page, name, 'Won')).toContainText('Dec 15, 2026')
  await expect(cardOf(page, name, 'Won')).toContainText('100%')
  expect((await boardFigures(page)).count).toBe(figures.count - 1)

  await page.goto(`/contacts/${contact.id}`)
  await expect(page.getByRole('main').getByText('Customer', { exact: true })).toBeVisible()
})

test('E-21: a card stays where it was dropped after a refresh', async ({ page, api }) => {
  // From the top of New: first, second, third, fourth
  const names: string[] = []
  for (let deal = 0; deal < 4; deal++) names.unshift((await api.deal()).name)
  const [first, second, third, fourth] = names
  const other = (await api.deal({ stage: 'qualified' })).name
  await openBoard(page)
  const top = async (stage: string, count: number) => (await cardNames(page, stage)).slice(0, count)
  expect(await top('New', 4)).toEqual([first, second, third, fourth])

  // Lower in its own column
  await dragOver(page, cardOf(page, first), cardOf(page, third), 10)
  await page.mouse.up()
  expect(await top('New', 4)).toEqual([second, third, first, fourth])

  // Higher
  await dragOver(page, cardOf(page, fourth), cardOf(page, third), -10)
  await page.mouse.up()
  expect(await top('New', 4)).toEqual([second, fourth, third, first])

  // Into the middle of another, and saved without a message for a move inside a column
  await dragOver(page, cardOf(page, other), cardOf(page, fourth), 10)
  await page.mouse.up()
  const final = [second, fourth, other, third, first]
  expect(await top('New', 5)).toEqual(final)
  await expect(page.getByText(`${other} moved to New.`)).toBeVisible()
  await expect(page.getByText(/ moved to /)).toHaveCount(1)

  await openBoard(page)
  expect(await top('New', 5)).toEqual(final)
})

test('E-21: a card can be dropped at the end of a column longer than the screen', async ({ page, api }) => {
  const { name } = await api.deal()
  const last = (await api.get<{ stage: string; position: number; name: string }[]>('/deals'))
    .filter(({ stage }) => stage === 'new')
    .sort((a, b) => b.position - a.position)[0].name
  await openBoard(page)
  const card = cardOf(page, name)
  await card.hover()
  await page.mouse.down()

  // Held near the bottom, the column scrolls by itself.
  const box = (await columnOf(page, 'New').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height - 20, { steps: 10 })
  await expect(cardOf(page, last, 'New')).toBeInViewport({ ratio: 1 })
  await expect.poll(async () => (await cardNames(page, 'New')).at(-1)).toBe(name)
  await page.mouse.up()

  await openBoard(page)
  expect((await cardNames(page, 'New')).slice(-2)).toEqual([last, name])
})

test('E-22: a Won card dragged to an open column asks for a close date', async ({ page, api }) => {
  const { name } = await api.deal({ stage: 'won', close_date: '2026-11-30' })
  await openBoard(page)
  const dialog = page.getByRole('dialog', { name: `Reopen ${name}` })

  await dragToColumn(page, name, 'Proposal')
  await expect(dialog).toContainText('When do you expect it to close?')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await expect(cardOf(page, name, 'Won')).toContainText('Nov 30, 2026')

  await dragToColumn(page, name, 'Proposal')
  await expect(dialog.getByLabel('Close date')).toHaveValue('2027-01-14')
  await dialog.getByLabel('Close date').fill('2027-02-20')
  await dialog.getByRole('button', { name: 'Move to Proposal' }).click()
  await expect(page.getByText(`${name} moved to Proposal.`)).toBeVisible()
  await expect(cardOf(page, name, 'Proposal')).toContainText('Feb 20, 2027')
  await expect(cardOf(page, name, 'Proposal')).toContainText('50%')
})

test('E-23: Add deal in a column starts the deal at that stage, at the top', async ({ page }) => {
  await openBoard(page)
  const name = unique('Added on the board')
  await page.getByRole('button', { name: 'Add deal to Proposal' }).click()
  const form = page.getByRole('dialog', { name: 'New deal' })
  await expect(form.getByRole('combobox', { name: 'Stage' })).toHaveText('Proposal')
  await expect(form.getByLabel('Probability of close')).toHaveValue('50')

  await form.getByLabel('Name').fill(name)
  await form.getByLabel('Value').fill('2,500')
  await pick(page, 'Organization', 'Brightline Logistics')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Deal saved.')).toBeVisible()

  await expect.poll(async () => (await cardNames(page, 'Proposal'))[0]).toBe(name)
  const card = cardOf(page, name, 'Proposal')
  for (const text of ['Brightline Logistics', '$2,500.00', '50%', 'Jan 14, 2027']) await expect(card).toContainText(text)
})

test('E-24: late cards say how late, and a click opens the deal', async ({ page, api }) => {
  const late = await api.deal({ close_date: '2026-12-03' })
  const yesterday = await api.deal({ close_date: '2026-12-14' })
  const today = await api.deal({ close_date: '2026-12-15' })
  await openBoard(page)
  await expect(cardOf(page, late.name)).toContainText('12 days late')
  await expect(cardOf(page, yesterday.name)).toContainText('1 day late')
  await expect(cardOf(page, today.name)).not.toContainText('late')

  await cardOf(page, late.name).click()
  await expect(page).toHaveURL(`/deals/${late.id}`)

  // A drag doesn't.
  await openBoard(page)
  await dragToColumn(page, late.name, 'New')
  await expect(page).toHaveURL('/pipeline')
})

test("E-25: when a move can't be saved, the card goes back and a message says so", async ({ page, api, guard }) => {
  guard.expect(/Failed to load resource.*500/)
  const { name } = await api.deal()
  await openBoard(page)
  const before = { names: await cardNames(page, 'New'), figures: await boardFigures(page) }
  await page.route('**/move', (route) => route.fulfill({ status: 500 }))

  await dragToColumn(page, name, 'Qualified')
  await expect(page.getByText("Couldn't move the deal. Try again.")).toBeVisible()
  expect(await cardNames(page, 'New')).toEqual(before.names)
  expect(await boardFigures(page)).toEqual(before.figures)

  // When the move asked first, its dialog stays open and says so.
  await dragToColumn(page, name, 'Lost')
  const dialog = page.getByRole('alertdialog')
  await dialog.getByRole('button', { name: 'Move to Lost' }).click()
  await expect(dialog.getByText("Couldn't move the deal. Try again.")).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  expect(await cardNames(page, 'New')).toEqual(before.names)
})

test('E-25: moves made one after another keep their order', async ({ page, api }) => {
  const first = await api.deal()
  const second = await api.deal()
  await openBoard(page)
  // The first reply comes late, after the second drop.
  let slow = true
  await page.route('**/move', async (route) => {
    if (slow) {
      slow = false
      await new Promise((resolve) => setTimeout(resolve, 1500))
    }
    await route.continue()
  })
  await dragToColumn(page, first.name, 'Qualified')
  await dragToColumn(page, second.name, 'Qualified')
  expect((await cardNames(page, 'Qualified')).slice(0, 2)).toEqual([second.name, first.name])
  await expect(page.getByText(`${second.name} moved to Qualified.`)).toBeVisible()
  expect((await cardNames(page, 'Qualified')).slice(0, 2)).toEqual([second.name, first.name])

  await openBoard(page)
  expect((await cardNames(page, 'Qualified')).slice(0, 2)).toEqual([second.name, first.name])
})
