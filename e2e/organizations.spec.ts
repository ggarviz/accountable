import { expect, rowNames, rowOf, test, unique } from './fixtures'

test('E-4: an organization can be added, found, sorted, edited and deleted', async ({ page, api }) => {
  const name = unique('Acme')
  await page.goto('/organizations')

  // Add
  await page.getByRole('button', { name: 'New organization' }).click()
  const form = page.getByRole('dialog', { name: 'New organization' })
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(form.getByLabel('Name')).toHaveAccessibleDescription('Enter a name.')
  await form.getByLabel('Name').fill(name)
  await form.getByLabel('Industry').fill('Aerospace')
  await form.getByLabel('Notes').fill('Met at the trade fair.')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Organization saved.')).toBeVisible()
  await expect(form).toBeHidden()

  // Find
  await page.getByRole('searchbox', { name: 'Search organizations' }).fill(name.toUpperCase())
  await expect(page.getByText('1 organization', { exact: true })).toBeVisible()
  expect(await rowNames(page)).toEqual([name])
  await page.getByRole('searchbox').fill('')

  // Sort: the default is Name, A to Z
  const byName = await rowNames(page)
  expect(byName).toEqual(byName.toSorted((a, b) => a.localeCompare(b, 'en', { numeric: true })))
  await page.getByRole('button', { name: 'Open value' }).click()
  await page.getByRole('button', { name: 'Open value' }).click()
  await expect(page.getByRole('columnheader', { name: 'Open value' })).toHaveAttribute('aria-sort', 'descending')
  expect((await rowNames(page))[0]).toBe('Sunfield Energy')

  // Edit, with a linked contact and deals to count
  const organization = (await api.get<{ id: number; name: string }[]>('/organizations')).find((o) => o.name === name)!
  const contact = await api.contact({ organization_id: organization.id })
  const deal = await api.deal({ organization_id: organization.id })
  await api.deal({ organization_id: organization.id, stage: 'lost' })
  await page.goto('/organizations')
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  const edit = page.getByRole('dialog', { name: 'Edit organization' })
  await expect(edit.getByLabel('Notes')).toHaveValue('Met at the trade fair.')
  await edit.getByLabel('Industry').fill('Space')
  await edit.getByRole('button', { name: 'Save' }).click()
  await expect(rowOf(page, name).getByRole('cell')).toHaveText(['Space', '', '1', '1', '$1,000.00', ''])

  // Delete: its contact and deals stay, with no organization
  await page.getByRole('button', { name: `Delete ${name}` }).click()
  const dialog = page.getByRole('alertdialog', { name: `Delete ${name}?` })
  await expect(dialog).toHaveAccessibleDescription(
    "Its 1 contact and 2 deals will stay, with no organization. This can't be undone.",
  )
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(rowOf(page, name)).toBeVisible()
  await page.getByRole('button', { name: `Delete ${name}` }).click()
  await dialog.getByRole('button', { name: 'Delete organization' }).click()
  await expect(page.getByText('Organization deleted.')).toBeVisible()
  await expect(rowOf(page, name)).toHaveCount(0)

  await page.goto('/contacts')
  await expect(rowOf(page, contact.name).getByRole('cell').first()).toHaveText('')
  await page.goto(`/deals?q=${deal.name}`)
  await expect(rowOf(page, deal.name).getByRole('cell').first()).toHaveText('')
})

test('E-5: changes, the search and the sort are still there after a refresh and after Back', async ({ page, api }) => {
  const industry = unique('Shipping')
  const { name } = await api.organization({ industry })
  await api.organization({ industry: `${industry} yard` })
  await page.goto(`/organizations?q=${industry}`)
  await page.getByRole('button', { name: `Edit ${name}` }).click()
  await page.getByRole('dialog').getByLabel('Industry').fill(`${industry} by sea`)
  await page.getByRole('dialog').getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Organization saved.')).toBeVisible()

  await page.goto('/organizations')
  await page.getByRole('searchbox').pressSequentially(industry)
  await page.getByRole('button', { name: 'Industry' }).click()
  await page.getByRole('button', { name: 'Industry' }).click()
  await expect(page).toHaveURL(`/organizations?q=${industry.replace(' ', '+')}&sort=industry&dir=desc`)

  async function checkTable() {
    await expect(page.getByRole('searchbox')).toHaveValue(industry)
    await expect(page.getByRole('columnheader', { name: 'Industry' })).toHaveAttribute('aria-sort', 'descending')
    expect(await rowNames(page)).toHaveLength(2)
    await expect(page.getByRole('row').nth(1)).toContainText(`${industry} yard`)
    await expect(rowOf(page, name)).toContainText(`${industry} by sea`)
  }
  await checkTable()
  await page.reload()
  await checkTable()
  await page.getByRole('link', { name: 'Contacts' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Contacts' })).toBeVisible()
  await page.goBack()
  await checkTable()

  // The section's own tab opens the table afresh.
  await page.getByRole('link', { name: 'Organizations' }).click()
  await expect(page.getByRole('searchbox')).toHaveValue('')
})

test('E-40: Industry suggests those in use, and a website gets https:// and opens in a new tab', async ({ page }) => {
  const name = unique('Brightline')
  await page.goto('/organizations')
  await page.getByRole('button', { name: 'New organization' }).click()
  const form = page.getByRole('dialog')
  const listId = await form.getByLabel('Industry').getAttribute('list')
  const suggestions = await page.locator(`[id="${listId}"] option`).evaluateAll((options) =>
    options.map((option) => (option as HTMLOptionElement).value),
  )
  expect(suggestions).toEqual(expect.arrayContaining(['Agriculture', 'Healthcare', 'Logistics']))
  expect(new Set(suggestions).size).toBe(suggestions.length)

  await form.getByLabel('Name').fill(name)
  await form.getByLabel('Website').fill('brightline.example')
  await form.getByRole('button', { name: 'Save' }).click()
  const link = rowOf(page, name).getByRole('link', { name: 'brightline.example (opens in a new tab)' })
  await expect(link).toHaveAttribute('href', 'https://brightline.example')
  await expect(link).toHaveAttribute('target', '_blank')
})
