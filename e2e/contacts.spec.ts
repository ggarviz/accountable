import { choose, expect, pick, rowNames, rowOf, test, unique } from './fixtures'

type Contact = { id: number; name: string; last_name: string | null; first_name: string; status: string }

test('E-6: a lead can be added, filtered, sorted, edited and deleted', async ({ page, api }) => {
  const lastName = unique('Zimmer')
  const name = `Ada ${lastName}`
  await page.goto('/contacts')

  // Add a lead
  await page.getByRole('button', { name: 'New contact' }).click()
  const form = page.getByRole('dialog', { name: 'New contact' })
  await expect(form.getByLabel('Status')).toHaveText('Lead')
  await form.getByLabel('First name').fill('Ada')
  await form.getByLabel('Last name').fill(lastName)
  await form.getByLabel('Email').fill('ada@example.com')
  await pick(page, 'Organization', 'Copperleaf Hotels')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Contact saved.')).toBeVisible()
  await expect(rowOf(page, name)).toContainText('Copperleaf Hotels')

  // Filter by each status, with its count
  const contacts = await api.get<Contact[]>('/contacts')
  for (const [label, status] of [
    ['Lead', 'lead'],
    ['Qualified', 'qualified'],
    ['Customer', 'customer'],
  ]) {
    const count = contacts.filter((contact) => contact.status === status).length
    await page.getByRole('radio', { name: `${label} ${count}`, exact: true }).click()
    await expect(page.getByText(`${count} contacts`, { exact: true })).toBeVisible()
    await expect(rowOf(page, name)).toHaveCount(status === 'lead' ? 1 : 0)
  }
  await page.getByRole('radio', { name: /^All/ }).click()

  // Sort by last name: Rosa has none, so she goes by her first name
  const order = contacts
    .toSorted((a, b) =>
      (a.last_name ?? a.first_name).localeCompare(b.last_name ?? b.first_name, 'en', { sensitivity: 'base' }) ||
      a.first_name.localeCompare(b.first_name),
    )
    .map((contact) => contact.name)
  expect(await rowNames(page)).toEqual(order.slice(0, 50))
  expect(order.indexOf('Rosa')).toBeGreaterThan(order.indexOf('Ryan Doyle'))

  // Edit
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await choose(page, 'Status', 'Qualified')
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(rowOf(page, name)).toContainText('Qualified')

  // Delete: the deal stays, with no main contact, and the activities go
  const { id } = contacts.find((contact) => contact.name === name)!
  const deal = await api.deal({ main_contact_id: id })
  const activity = { type: 'note', description: 'Prefers email', occurred_at: '2026-12-14T18:00:00Z' }
  await api.post('/activities', { ...activity, contact_id: id })
  await api.post('/activities', { ...activity, contact_id: id })
  await page.getByRole('button', { name: `Delete ${name}` }).click()
  const dialog = page.getByRole('alertdialog', { name: `Delete ${name}?` })
  await expect(dialog).toHaveAccessibleDescription(
    `The 1 deal with ${name} as main contact will stay, with no main contact. ` +
      `The 2 activities logged on ${name} will be deleted. This can't be undone.`,
  )
  await dialog.getByRole('button', { name: 'Delete contact' }).click()
  await expect(page.getByText('Contact deleted.')).toBeVisible()
  await expect(rowOf(page, name)).toHaveCount(0)

  expect(await api.get(`/deals/${deal.id}`)).toMatchObject({ main_contact_id: null, main_contact_name: null })
  expect(await api.get(`/deals/${deal.id}/timeline`)).toEqual([])
})
