import { closeDeal, expect, test, timeline, unique } from './fixtures'

test('E-13: a note logged on a contact shows first in their timeline', async ({ page, api }) => {
  const contact = await api.contact()
  await api.activity({ contact_id: contact.id, description: 'Met at the trade fair.' })
  await page.goto(`/contacts/${contact.id}`)
  await expect(timeline(page)).toHaveCount(1)

  await page.getByRole('button', { name: 'Log activity' }).click()
  await expect(page.getByLabel('Description')).toHaveAccessibleDescription('Enter a description.')

  await page.getByLabel('Description').fill('Prefers email.\nNot on Fridays.')
  await page.getByRole('button', { name: 'Log activity' }).click()
  await expect(page.getByText('Activity logged.')).toBeVisible()
  await expect(page.getByLabel('Description')).toHaveValue('')
  for (const refresh of [false, true]) {
    if (refresh) await page.reload()
    await expect(timeline(page)).toHaveCount(2)
    await expect(timeline(page).first()).toContainText('Note')
    await expect(timeline(page).first()).toContainText('Prefers email. Not on Fridays.')
    await expect(timeline(page).first()).toContainText('Dec 15, 2026')
    // It's on the contact's own page, so it doesn't name them.
    await expect(timeline(page).first().getByRole('link')).toHaveCount(0)
  }
})

test("E-14: a call logged on a deal shows in the deal's, its main contact's and its organization's timelines", async ({
  page,
  api,
}) => {
  const organization = await api.organization()
  const contact = await api.contact({ organization_id: organization.id })
  const deal = await api.deal({ organization_id: organization.id, main_contact_id: contact.id })
  await api.activity({ contact_id: contact.id, description: 'Introduced by a partner.' })
  const call = unique('Agreed the scope')

  await page.goto(`/deals/${deal.id}`)
  await expect(page.getByText('No activity yet.')).toBeVisible()
  await page.getByRole('radio', { name: 'Call' }).click()
  await page.getByLabel('Description').fill(call)
  await page.getByLabel('When').fill('2026-12-14T14:30')
  await page.getByLabel('Follow-up date').fill('2026-12-20')
  await page.getByRole('button', { name: 'Log activity' }).click()
  await expect(timeline(page)).toHaveCount(1)
  await expect(timeline(page)).toContainText('Dec 14, 2026, 2:30 PM')
  await expect(timeline(page)).toContainText('Follow up by Dec 20, 2026')
  await expect(timeline(page).getByRole('link')).toHaveCount(0)

  for (const address of [`/contacts/${contact.id}`, `/organizations/${organization.id}`]) {
    await page.goto(address)
    const entry = timeline(page).filter({ hasText: call })
    await expect(entry).toHaveCount(1)
    await expect(entry).toContainText(`Call on ${deal.name}`)
    await expect(entry.getByRole('link', { name: deal.name })).toHaveAttribute('href', `/deals/${deal.id}`)
  }
  // The organization's page names the contact too, and logs nothing itself.
  await expect(timeline(page).filter({ hasText: 'Introduced by a partner.' })).toContainText(`Note with ${contact.name}`)
  await expect(page.getByRole('button', { name: 'Log activity' })).toHaveCount(0)
})

test('E-15: an activity can be edited and deleted', async ({ page, api }) => {
  const deal = await api.deal()
  await api.activity({ deal_id: deal.id, description: 'Sent the quote' })
  await api.activity({ deal_id: deal.id, description: 'Older note', occurred_at: '2026-12-01T18:00:00Z' })
  await page.goto(`/deals/${deal.id}`)
  const entry = timeline(page).first()

  await entry.getByRole('button', { name: 'Note of Dec 14, 2026, 10:00 AM: edit or delete' }).click()
  await page.getByRole('menuitem', { name: 'Edit' }).click()
  const form = page.getByRole('dialog', { name: 'Edit activity' })
  await expect(form.getByLabel('Description')).toHaveValue('Sent the quote')
  await expect(form.getByLabel('When')).toHaveValue('2026-12-14T10:00')
  await form.getByRole('radio', { name: 'Email' }).click()
  await form.getByLabel('Description').fill('Sent the second quote')
  await form.getByLabel('Follow-up date').fill('2026-12-18')
  await form.getByRole('button', { name: 'Save' }).click()
  await expect(page.getByText('Activity saved.')).toBeVisible()
  await expect(entry).toContainText('Email')
  await expect(entry).toContainText('Sent the second quote')
  await expect(entry).toContainText('Follow up by Dec 18, 2026')

  await entry.getByRole('button', { name: /^Email of .* edit or delete$/ }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  const dialog = page.getByRole('alertdialog', { name: 'Delete this email?' })
  await expect(dialog).toHaveAccessibleDescription("This can't be undone.")
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(timeline(page)).toHaveCount(2)

  await entry.getByRole('button', { name: /^Email of .* edit or delete$/ }).click()
  await page.getByRole('menuitem', { name: 'Delete' }).click()
  await dialog.getByRole('button', { name: 'Delete email' }).click()
  await expect(page.getByText('Activity deleted.')).toBeVisible()
  await expect(timeline(page)).toHaveCount(1)
  await expect(timeline(page)).toContainText('Older note')
})

test('E-16: the stage bar moves a deal, by the deal rules', async ({ page, api }) => {
  const contact = await api.contact({ status: 'lead' })
  const deal = await api.deal({ stage: 'proposal', main_contact_id: contact.id, close_date: '2027-02-01' })
  const details = page.getByRole('region', { name: 'Details' })
  const current = (stage: string) => page.getByRole('button', { name: `${stage}, the current stage` })
  await page.goto(`/deals/${deal.id}`)
  await expect(current('Proposal')).toHaveAttribute('aria-current', 'true')

  await page.getByRole('button', { name: 'Move to Negotiation' }).click()
  await expect(page.getByText(`${deal.name} moved to Negotiation.`)).toBeVisible()
  await expect(current('Negotiation')).toBeVisible()
  await expect(timeline(page)).toHaveCount(1)
  await expect(timeline(page).first()).toContainText('Moved from Proposal to Negotiation')
  // A stage change can't be edited or deleted (RULE-3).
  await expect(timeline(page).first().getByRole('button')).toHaveCount(0)
  await expect(details).toContainText('75%')
  await expect(details).toContainText('Feb 1, 2027')

  // Won asks first, and Cancel leaves the deal where it was
  await page.getByRole('button', { name: 'Move to Won' }).click()
  const confirm = page.getByRole('alertdialog', { name: `Move ${deal.name} to Won?` })
  await expect(confirm).toHaveAccessibleDescription(
    `Its close date will be today, and ${contact.name} will become a customer.`,
  )
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused()
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await expect(confirm).toBeHidden()
  await expect(current('Negotiation')).toBeVisible()
  await expect(timeline(page)).toHaveCount(1)

  // Confirmed, it closes today, and the main contact becomes a customer
  await closeDeal(page, 'Won')
  await expect(page.getByText(`${deal.name} won. ${contact.name} is now a customer.`)).toBeVisible()
  await expect(timeline(page).first()).toContainText('Moved from Negotiation to Won')
  await expect(details).toContainText('Dec 15, 2026')
  expect(await api.get(`/contacts/${contact.id}`)).toMatchObject({ status: 'customer' })

  // Reopening asks for a close date. Cancel leaves the deal where it was
  await page.getByRole('button', { name: 'Move to Proposal' }).click()
  const dialog = page.getByRole('dialog', { name: `Reopen ${deal.name}` })
  await expect(dialog).toHaveAccessibleDescription('When do you expect it to close?')
  await expect(dialog.getByLabel('Close date')).toBeFocused()
  await expect(dialog.getByLabel('Close date')).toHaveValue('2027-01-14')
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await expect(current('Won')).toBeVisible()

  await page.getByRole('button', { name: 'Move to Proposal' }).click()
  await dialog.getByLabel('Close date').fill('2027-03-10')
  await dialog.getByRole('button', { name: 'Move to Proposal' }).click()
  await expect(dialog).toBeHidden()
  await expect(current('Proposal')).toBeVisible()
  await expect(details).toContainText('Mar 10, 2027')
  await expect(timeline(page).first()).toContainText('Moved from Won to Proposal')
  await expect(timeline(page)).toHaveCount(3)

  // Lost asks first too
  await closeDeal(page, 'Lost')
  await expect(page.getByText(`${deal.name} moved to Lost.`)).toBeVisible()
  await expect(details).toContainText('Dec 15, 2026')
})

test("E-16: when a move can't be saved, a message says so and the deal stays", async ({ page, api, guard }) => {
  guard.expect(/Failed to load resource/)
  const deal = await api.deal()
  await page.goto(`/deals/${deal.id}`)
  await page.route('**/move', (route) => route.fulfill({ status: 500 }))
  await page.getByRole('button', { name: 'Move to Qualified' }).click()
  await expect(page.getByText("Couldn't move the deal. Try again.")).toBeVisible()
  await expect(page.getByRole('button', { name: 'New, the current stage' })).toBeVisible()

  // When the move asked first, its dialog stays open and says so
  await page.getByRole('button', { name: 'Move to Won' }).click()
  const confirm = page.getByRole('alertdialog')
  await confirm.getByRole('button', { name: 'Move to Won' }).click()
  await expect(confirm.getByText("Couldn't move the deal. Try again.")).toBeVisible()
  await confirm.getByRole('button', { name: 'Cancel' }).click()
  await expect(page.getByRole('button', { name: 'New, the current stage' })).toBeVisible()
})

test('E-17: an overdue follow-up says so, and its Done checkbox ticks and unticks', async ({ page, api }) => {
  const contact = await api.contact()
  const deal = await api.deal({ main_contact_id: contact.id })
  const late = await api.activity({ deal_id: deal.id, description: 'Send the draft', follow_up_date: '2026-12-14' })
  await api.activity({ deal_id: deal.id, description: 'Book the visit', follow_up_date: '2026-12-15' })
  await page.goto(`/deals/${deal.id}`)

  const overdue = timeline(page).filter({ hasText: 'Send the draft' })
  await expect(overdue.getByText('Overdue', { exact: true })).toBeVisible()
  // Due today isn't overdue yet
  await expect(timeline(page).filter({ hasText: 'Book the visit' }).getByText('Overdue')).toHaveCount(0)

  const done = overdue.getByRole('checkbox', { name: 'Done: Send the draft' })
  await expect(done).not.toBeChecked()
  await done.click()
  await expect(done).toBeChecked()
  await expect(overdue.getByText('Overdue')).toHaveCount(0)

  // It's done in every timeline it appears in, and there it can be unticked again
  type Entry = { id: number; follow_up_done: boolean }
  const saved = async () =>
    (await api.get<Entry[]>(`/deals/${deal.id}/timeline`)).find(({ id }) => id === late.id)!.follow_up_done
  await expect.poll(saved).toBe(true)
  await page.goto(`/contacts/${contact.id}`)
  await expect(done).toBeChecked()
  await done.click()
  await expect(done).not.toBeChecked()
  await expect(overdue.getByText('Overdue')).toBeVisible()
  await expect.poll(saved).toBe(false)
})
