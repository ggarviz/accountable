import type { Page } from '@playwright/test'

import { expect, rowOf, test, timeline, unique } from './fixtures'

/** The items of a list on a record's page, such as an organization's Contacts. */
function listed(page: Page, section: string) {
  return page.getByRole('region', { name: section }).getByRole('listitem')
}

async function follow(page: Page, link: string, heading = link) {
  await page.getByRole('link', { name: link, exact: true }).first().click()
  await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible()
  await expect(page).toHaveTitle(`${heading} – Accountable`)
}

test('E-11: each record page shows its linked records, and every link works', async ({ page, api }) => {
  const organization = await api.organization({
    website: 'northwind.example',
    industry: 'Logistics',
    notes: 'Met at the trade fair.',
  })
  const linked = { organization_id: organization.id }
  const contact = await api.contact({
    ...linked,
    job_title: 'Operations Director',
    email: 'robin@northwind.example',
    phone: '(415) 555-0100',
    status: 'qualified',
  })
  const colleague = await api.contact(linked)
  const won = await api.deal({ ...linked, stage: 'won', close_date: '2026-11-03' })
  const late = await api.deal({
    ...linked,
    main_contact_id: contact.id,
    stage: 'proposal',
    value_cents: 3_600_000,
    close_date: '2026-12-01',
  })

  // From the table to the organization
  await page.goto(`/organizations?q=${organization.name}`)
  await rowOf(page, organization.name).getByRole('link', { name: organization.name }).click()
  await expect(page.getByRole('heading', { level: 1, name: organization.name })).toBeVisible()
  const details = page.getByRole('region', { name: 'Details' })
  await expect(details).toContainText('Logistics')
  await expect(details).toContainText('Met at the trade fair.')
  await expect(details.getByRole('link')).toHaveAttribute('target', '_blank')
  await expect(listed(page, 'Contacts')).toHaveCount(2)
  await expect(listed(page, 'Contacts').filter({ hasText: contact.name })).toContainText('Operations DirectorQualified')
  await expect(listed(page, 'Contacts').filter({ hasText: colleague.name })).toContainText('Lead')
  // Open deals come first
  await expect(listed(page, 'Deals')).toHaveText([
    `${late.name}$36,000.00Dec 1, 2026LateProposal`,
    `${won.name}$1,000.00Nov 3, 2026Won`,
  ])

  // To the contact
  await follow(page, contact.name)
  await expect(details).toContainText('Operations Director')
  await expect(details).toContainText('robin@northwind.example')
  await expect(details).toContainText('(415) 555-0100')
  await expect(listed(page, 'Deals')).toHaveText([`${late.name}$36,000.00Dec 1, 2026LateProposal`])

  // To the deal
  await follow(page, late.name)
  for (const [term, value] of [
    ['Value', '$36,000.00'],
    ['Expected revenue', '$18,000.00'],
    ['Probability', '50%'],
    ['Close date', 'Dec 1, 2026Late'],
    ['Organization', organization.name],
    ['Main contact', contact.name],
  ]) {
    const row = details.locator('dl > div').filter({ has: page.getByText(term, { exact: true }) })
    await expect(row.getByRole('definition')).toHaveText(value)
  }

  // And back to both
  await follow(page, contact.name)
  await follow(page, organization.name)
  await follow(page, won.name)
  await expect(details).toContainText('Main contactNone')
})

test('E-11: a record can be edited on its page', async ({ page, api }) => {
  const deal = await api.deal()
  const name = unique('Renamed')
  await page.goto(`/deals/${deal.id}`)
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  const form = page.getByRole('dialog', { name: 'Edit deal' })
  await form.getByLabel('Name').fill(name)
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Deal saved.')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name })).toBeVisible()
})

for (const kind of ['organization', 'contact', 'deal'] as const) {
  test(`E-12: a delete on one of the ${kind}s' pages goes back to their table`, async ({ page, api, guard }) => {
    const { id, name } = await api[kind]()
    const Kind = kind[0].toUpperCase() + kind.slice(1)
    await page.goto('/')
    await page.goto(`/${kind}s/${id}`)
    await page.getByRole('button', { name: 'Delete', exact: true }).click()
    const dialog = page.getByRole('alertdialog', { name: `Delete ${name}?` })
    await expect(dialog).toHaveAccessibleDescription("This can't be undone.")
    await dialog.getByRole('button', { name: `Delete ${kind}` }).click()
    await expect(page).toHaveURL(`/${kind}s`)
    await expect(page.getByText(`${Kind} deleted.`)).toBeVisible()
    await expect(page.getByRole('rowheader').first()).toBeVisible()
    await expect(rowOf(page, name)).toHaveCount(0)

    // Until here nothing asked for the deleted record. Its address, opened on purpose, does.
    expect(guard.problems).toEqual([])
    guard.expect(/Failed to load resource.*404/)
    await page.goto(`/${kind}s/${id}`)
    await expect(page.getByText(`This ${kind} doesn't exist. It may have been deleted.`)).toBeVisible()
    await page.getByRole('link', { name: `Go to ${kind}s` }).click()
    await expect(page.getByRole('heading', { level: 1, name: `${Kind}s` })).toBeVisible()
  })
}

test("E-12: an address that isn't a record's number says it doesn't exist", async ({ page, guard }) => {
  guard.expect(/Failed to load resource.*404/)
  await page.goto('/deals/website')
  await expect(page.getByText("This deal doesn't exist. It may have been deleted.")).toBeVisible()
  await expect(timeline(page)).toHaveCount(0)
})
