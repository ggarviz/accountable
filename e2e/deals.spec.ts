import { choose, expect, pick, rowNames, rowOf, test, unique } from './fixtures'

type Deal = { id: number; name: string; stage: string; close_date: string; late: boolean }

const OPEN = ['new', 'qualified', 'proposal', 'negotiation']
const RASPBERRY_INK = 'rgb(217, 19, 66)'

test('E-7: deals open on Open, earliest close date first, and late deals stand out', async ({ page, api }) => {
  await page.goto('/deals')
  await expect(page.getByRole('radio', { name: /^Open/ })).toBeChecked()
  await expect(page.getByRole('columnheader', { name: 'Close date' })).toHaveAttribute('aria-sort', 'ascending')

  const open = (await api.get<Deal[]>('/deals')).filter(({ stage }) => OPEN.includes(stage))
  const dates = new Map(open.map(({ name, close_date }) => [name, close_date]))
  const shown = (await rowNames(page)).map((name) => dates.get(name)!)
  expect(shown).toEqual([...dates.values()].sort())

  const late = open.filter((deal) => deal.late).toSorted((a, b) => a.close_date.localeCompare(b.close_date))
  expect(late.length).toBeGreaterThanOrEqual(3)
  expect((await rowNames(page)).slice(0, late.length)).toEqual(late.map(({ name }) => name))

  const lateDate = rowOf(page, 'Loyalty program').getByText('Nov 30, 2026')
  await expect(lateDate).toHaveCSS('color', RASPBERRY_INK)
  await expect(rowOf(page, 'Loyalty program').getByText('Late', { exact: true })).toBeVisible()
  await expect(rowOf(page, 'Website redesign').getByText('Late', { exact: true })).toHaveCount(0)
})

test('E-8: each filter shows the right deals', async ({ page, api }) => {
  const deals = await api.get<Deal[]>('/deals')
  await page.goto('/deals')
  await expect(page.getByRole('radio')).toHaveText([
    /^All/,
    /^Open/,
    /^Won/,
    /^Lost/,
    /^New/,
    /^Qualified/,
    /^Proposal/,
    /^Negotiation/,
  ])
  for (const [label, stages] of [
    ['All', [...OPEN, 'won', 'lost']],
    ['Open', OPEN],
    ['Won', ['won']],
    ['Lost', ['lost']],
    ['New', ['new']],
    ['Qualified', ['qualified']],
    ['Proposal', ['proposal']],
    ['Negotiation', ['negotiation']],
  ] as const) {
    const matching = deals.filter(({ stage }) => (stages as readonly string[]).includes(stage)).map(({ name }) => name)
    await page.getByRole('radio', { name: `${label} ${matching.length}`, exact: true }).click()
    await expect(page.getByText(`${matching.length} deals`, { exact: true })).toBeVisible()
    const shown = await rowNames(page)
    expect(shown).toHaveLength(Math.min(matching.length, 50))
    expect(matching).toEqual(expect.arrayContaining(shown))
  }
})

test('E-9: a deal can be added, edited and deleted', async ({ page, api }) => {
  const name = unique('Harbor map')
  await page.goto('/deals')

  // Add, from the top bar
  await page.getByRole('button', { name: 'New deal' }).click()
  const form = page.getByRole('dialog', { name: 'New deal' })
  await expect(form.getByLabel('Close date')).toHaveValue('2027-01-14')
  await form.getByLabel('Name').fill(name)
  await form.getByLabel('Value').fill('12,345.67')
  await pick(page, 'Organization', 'Northgate Media')
  await pick(page, 'Main contact', 'Sofia Alvarez')
  await choose(page, 'Stage', 'Qualified')
  await expect(form.getByLabel('Probability of close (%)')).toHaveValue('25')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Deal saved.')).toBeVisible()
  await expect(form).toBeHidden()
  await expect(rowOf(page, name).getByRole('cell')).toHaveText([
    'Northgate Media',
    'Sofia Alvarez',
    'Qualified',
    '$12,345.67',
    '25%',
    '$3,086.42',
    'Jan 14, 2027',
    '',
  ])

  // Edit: a new stage fills in its probability
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  const edit = page.getByRole('dialog', { name: 'Edit deal' })
  await expect(edit.getByLabel('Value')).toHaveValue('12,345.67')
  await choose(page, 'Stage', 'Negotiation')
  await expect(edit.getByLabel('Probability of close (%)')).toHaveValue('75')
  await edit.getByRole('button', { name: 'Save' }).click()
  await expect(edit).toBeHidden()
  await expect(rowOf(page, name)).toContainText('Negotiation')
  await expect(rowOf(page, name)).toContainText('75%')

  // Delete: the dialog counts its activities and its stage history
  const { id } = (await api.get<Deal[]>('/deals')).find((deal) => deal.name === name)!
  await api.post('/activities', {
    type: 'call',
    description: 'Agreed the scope',
    occurred_at: '2026-12-14T18:00:00Z',
    deal_id: id,
  })
  await page.getByRole('button', { name: `Delete ${name}` }).click()
  const dialog = page.getByRole('alertdialog', { name: `Delete ${name}?` })
  await expect(dialog).toHaveAccessibleDescription(
    "Its 1 activity and its stage history will be deleted. This can't be undone.",
  )
  await dialog.getByRole('button', { name: 'Delete deal' }).click()
  await expect(page.getByText('Deal deleted.')).toBeVisible()
  await expect(rowOf(page, name)).toHaveCount(0)
  expect((await api.get<Deal[]>('/deals')).some((deal) => deal.id === id)).toBe(false)
})

test('E-9: the message after saving a won deal names the new customer', async ({ page, api }) => {
  const first = await api.contact({ status: 'lead' })
  const second = await api.contact({ status: 'qualified' })
  const name = unique('Won at once')
  await page.goto('/deals?filter=won')

  // Created at Won
  await page.getByRole('button', { name: 'New deal' }).click()
  await page.getByRole('dialog').getByLabel('Name').fill(name)
  await page.getByRole('dialog').getByLabel('Value').fill('100')
  await pick(page, 'Main contact', first.name)
  await choose(page, 'Stage', 'Won')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText(`Deal saved. ${first.name} is now a customer.`)).toBeVisible()

  // Won already, with a new main contact
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await pick(page, 'Main contact', second.name)
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText(`Deal saved. ${second.name} is now a customer.`)).toBeVisible()
})

test('E-10: a long table shows 50 rows a page', async ({ page, api }) => {
  for (let index = 0; index < 45; index++) await api.organization()
  const total = (await api.get<unknown[]>('/organizations')).length

  await page.goto('/organizations')
  await expect(page.getByText(`1–50 of ${total}`)).toBeVisible()
  const first = await rowNames(page)
  expect(first).toHaveLength(50)

  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText(`51–${total} of ${total}`)).toBeVisible()
  const second = await rowNames(page)
  expect(second).toHaveLength(total - 50)
  expect(second.filter((name) => first.includes(name))).toEqual([])

  await page.getByRole('button', { name: 'Previous' }).click()
  expect(await rowNames(page)).toEqual(first)
})

test("E-41: a year of more than four digits can't be typed, so a form's date always reads as one", async ({ page }) => {
  await page.goto('/deals')
  await page.getByRole('button', { name: 'New deal' }).click()
  const closeDate = page.getByRole('dialog').getByLabel('Close date')
  await closeDate.click()
  await page.keyboard.press('Home')
  await page.keyboard.type('010120275')
  await expect(closeDate).toHaveValue(/^\d{4}-\d{2}-\d{2}$/)
  await expect(page.getByRole('dialog', { name: 'New deal' })).toBeVisible()
})
