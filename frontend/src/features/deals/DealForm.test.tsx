/** F-15: the deal form (DEAL-6, DEAL-7, FMT-5). */

import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'

import { fakeServer, renderInApp } from '@/test/app'
import type { Deal } from './deal'
import { DealForm } from './DealForm'

const DEAL: Deal = {
  id: 7,
  name: 'Website redesign',
  organization_id: null,
  organization_name: null,
  main_contact_id: null,
  main_contact_name: null,
  main_contact_is_customer: null,
  stage: 'proposal',
  value_cents: 3600000,
  probability: 60,
  expected_cents: 2160000,
  close_date: '2026-12-22',
  late: false,
  days_late: 0,
  position: 0,
  furthest_stage: 'proposal',
  created_at: '2026-10-12T17:00:00Z',
  updated_at: '2026-10-12T17:00:00Z',
}

beforeEach(() => {
  // Only the date is fixed, so waiting still works.
  vi.useFakeTimers({ now: new Date(2026, 11, 15, 10), toFake: ['Date'] })
})
afterEach(() => {
  vi.useRealTimers()
})

function show(deal?: Deal) {
  const saved = fakeServer()
  const onClose = vi.fn()
  renderInApp(<DealForm open onClose={onClose} deal={deal} />)
  const user = userEvent.setup()
  return {
    saved,
    user,
    chooseStage: async (name: string) => {
      await user.click(screen.getByRole('combobox', { name: 'Stage' }))
      await user.click(await screen.findByRole('option', { name }))
    },
    save: async () => {
      await user.click(screen.getByRole('button', { name: 'Save' }))
      await waitFor(() => expect(onClose).toHaveBeenCalled())
    },
  }
}

const probability = () => screen.getByLabelText('Probability of close (%)')
const closeDate = () => screen.getByLabelText('Close date')

it('starts a new deal at New, 10% and 30 days from today', () => {
  show()
  expect(screen.getByRole('combobox', { name: 'Stage' })).toHaveTextContent('New')
  expect(probability()).toHaveValue('10')
  expect(closeDate()).toHaveValue('2027-01-14')
  expect(closeDate()).toHaveAccessibleDescription('Jan 14, 2027')
})

it("fills in the chosen stage's probability, which can then be changed", async () => {
  const { user, chooseStage, save, saved } = show()
  await user.type(screen.getByLabelText('Name'), 'Website redesign')
  await user.type(screen.getByLabelText('Value'), '1,234.56')
  await chooseStage('Negotiation')
  expect(probability()).toHaveValue('75')

  await user.clear(probability())
  await user.type(probability(), '80')
  await save()
  expect(saved).toEqual([
    {
      call: 'POST /deals',
      body: {
        name: 'Website redesign',
        organization_id: null,
        main_contact_id: null,
        stage: 'negotiation',
        value_cents: 123456,
        probability: 80,
        close_date: '2027-01-14',
      },
    },
  ])
})

it('fills in 30 days from today when a Won deal goes back to an open stage', async () => {
  const { chooseStage } = show({ ...DEAL, stage: 'won', probability: 100, close_date: '2026-11-03' })
  await chooseStage('Proposal')
  expect(closeDate()).toHaveValue('2027-01-14')
  expect(probability()).toHaveValue('50')
})

it('saves only the fields that changed', async () => {
  const { user, save, saved } = show(DEAL)
  await user.clear(screen.getByLabelText('Name'))
  await user.type(screen.getByLabelText('Name'), 'Website refresh')
  await save()
  expect(saved).toEqual([{ call: 'PATCH /deals/7', body: { name: 'Website refresh' } }])
})

it('sends the probability with a new stage, even when it is the same as before', async () => {
  const { user, chooseStage, save, saved } = show(DEAL)
  await chooseStage('Negotiation')
  await user.clear(probability())
  await user.type(probability(), '60')
  await save()
  // Left out, the deal would get Negotiation's 75%, not the 60% on the screen.
  expect(saved[0].body).toEqual({ stage: 'negotiation', probability: 60, close_date: '2026-12-22' })
})

it('shows each problem under its field', async () => {
  const { user, saved } = show()
  await user.type(screen.getByLabelText('Value'), '-5')
  await user.clear(probability())
  await user.type(probability(), '101')
  await user.clear(closeDate())
  await user.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText('Enter a name.')).toBeVisible()
  expect(screen.getByLabelText('Name')).toHaveAccessibleDescription('Enter a name.')
  expect(screen.getByLabelText('Value')).toHaveAccessibleDescription('Enter an amount of zero or more.')
  expect(probability()).toHaveAccessibleDescription('Enter a whole number from 0 to 100.')
  expect(closeDate()).toHaveAccessibleDescription('Enter a close date.')
  expect(saved).toEqual([])
})

it("stays open with what was typed when it can't be saved", async () => {
  const onClose = vi.fn()
  fakeServer({ 'POST /deals': { status: 500, body: {} } })
  renderInApp(<DealForm open onClose={onClose} />)
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Name'), 'Website redesign')
  await user.type(screen.getByLabelText('Value'), '1,234.56')
  await user.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText("Couldn't save. Try again.")).toBeVisible()
  expect(onClose).not.toHaveBeenCalled()
  expect(screen.getByLabelText('Name')).toHaveValue('Website redesign')
  expect(screen.getByLabelText('Value')).toHaveValue('1,234.56')
  expect(screen.getByRole('button', { name: 'Save' })).toBeEnabled()
})
