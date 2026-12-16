/** F-23: a delete that can't be checked or done (DEL-1). The end-to-end tests cover the ones that work. */

import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { fakeServer, renderInApp } from '@/test/app'
import { DeleteDialog } from './DeleteDialog'

function show(onConfirm: () => Promise<void>) {
  const onClose = vi.fn()
  renderInApp(
    <DeleteDialog<{ deal_count: number }>
      open
      onClose={onClose}
      title="Delete Maria Chen?"
      impactPath="/contacts/4/delete-impact"
      describe={({ deal_count }) => `${deal_count} deals will stay.`}
      confirmLabel="Delete contact"
      onConfirm={onConfirm}
    />,
  )
  return { onClose, confirm: () => screen.getByRole('button', { name: 'Delete contact' }) }
}

it("can't be confirmed when what it will change is unknown", async () => {
  fakeServer({ 'GET /contacts/4/delete-impact': { status: 500, body: {} } })
  const onConfirm = vi.fn(async () => {})
  const { confirm } = show(onConfirm)
  expect(confirm()).toBeDisabled()

  expect(await screen.findByText("Couldn't check what this will change. Close this and try again.")).toBeVisible()
  expect(confirm()).toBeDisabled()
  await userEvent.click(confirm())
  expect(onConfirm).not.toHaveBeenCalled()
})

it("stays open and says so when the record can't be deleted, and can try again", async () => {
  fakeServer({ 'GET /contacts/4/delete-impact': { body: { deal_count: 2 } } })
  const onConfirm = vi.fn(async () => {}).mockRejectedValueOnce(new Error('failed with status 500'))
  const { onClose, confirm } = show(onConfirm)
  expect(await screen.findByText('2 deals will stay.')).toBeVisible()

  await userEvent.click(confirm())
  expect(await screen.findByText("Couldn't delete. Try again.")).toBeVisible()
  expect(onClose).not.toHaveBeenCalled()

  await userEvent.click(confirm())
  await waitFor(() => expect(onClose).toHaveBeenCalledOnce())
  expect(onConfirm).toHaveBeenCalledTimes(2)
})
