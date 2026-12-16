/** F-20: what logging and editing an activity save (ACT-1, ACT-2, FMT-3, FMT-5). */

import { fireEvent, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { fakeServer, renderInApp } from '@/test/app'
import type { Activity } from './activity'
import { ActivityDialog } from './ActivityDialog'
import { ActivityForm } from './ActivityForm'

beforeEach(() => {
  // Only the date is fixed, so waiting still works.
  vi.useFakeTimers({ now: new Date(2026, 11, 15, 10), toFake: ['Date'] })
})
afterEach(() => {
  vi.useRealTimers()
})

const description = () => screen.getByLabelText('Description')
const when = () => screen.getByLabelText('When')
const followUpDate = () => screen.getByLabelText('Follow-up date')

describe('logging', () => {
  function show(record: { type: 'contact' | 'deal'; id: number }) {
    const saved = fakeServer()
    renderInApp(<ActivityForm record={record} />)
    const user = userEvent.setup()
    return { saved, user, log: () => user.click(screen.getByRole('button', { name: 'Log activity' })) }
  }

  it('starts with a note happening now, and leaves an untouched time to the server', async () => {
    const { saved, user, log } = show({ type: 'contact', id: 4 })
    expect(screen.getByRole('radio', { name: 'Note' })).toBeChecked()
    expect(when()).toHaveValue('2026-12-15T10:00')
    expect(when()).toHaveAccessibleDescription('Dec 15, 2026, 10:00 AM')

    await user.type(description(), '  Prefers email  ')
    await log()
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0]).toEqual({
      call: 'POST /activities',
      body: { contact_id: 4, type: 'note', description: 'Prefers email', follow_up_date: null },
    })
    await waitFor(() => expect(description()).toHaveValue(''))
  })

  it('saves the time and follow-up date given, the time in UTC', async () => {
    const { saved, user, log } = show({ type: 'deal', id: 7 })
    await user.click(screen.getByRole('radio', { name: 'Call' }))
    await user.type(description(), 'Agreed the scope')
    fireEvent.change(when(), { target: { value: '2026-12-14T14:30' } })
    fireEvent.change(followUpDate(), { target: { value: '2026-12-20' } })
    expect(followUpDate()).toHaveAccessibleDescription('Dec 20, 2026')
    await log()
    await waitFor(() => expect(saved).toHaveLength(1))
    expect(saved[0].body).toEqual({
      deal_id: 7,
      type: 'call',
      description: 'Agreed the scope',
      occurred_at: '2026-12-14T22:30:00.000Z',
      follow_up_date: '2026-12-20',
    })
  })

  it('keeps showing the time it is now, on a page left open, until a time is set', async () => {
    const { user } = show({ type: 'contact', id: 4 })
    vi.setSystemTime(new Date(2026, 11, 15, 13, 45))
    await user.click(description())
    expect(when()).toHaveValue('2026-12-15T13:45')

    fireEvent.change(when(), { target: { value: '2026-12-14T09:00' } })
    vi.setSystemTime(new Date(2026, 11, 15, 14, 0))
    await user.click(followUpDate())
    expect(when()).toHaveValue('2026-12-14T09:00')
  })

  it('shows each problem under its field, and saves nothing', async () => {
    const { saved, log } = show({ type: 'contact', id: 4 })
    fireEvent.change(when(), { target: { value: '' } })
    await log()
    await waitFor(() => expect(description()).toHaveAccessibleDescription('Enter a description.'))
    expect(when()).toHaveAccessibleDescription('Enter a date and time.')
    expect(saved).toEqual([])
  })
})

describe('editing', () => {
  const CALL: Activity = {
    kind: 'activity',
    id: 9,
    at: '2026-12-10T18:20:35Z',
    type: 'call',
    description: 'Agreed the scope',
    occurred_at: '2026-12-10T18:20:35Z',
    follow_up_date: '2026-12-12',
    follow_up_done: true,
    overdue: false,
    contact_id: null,
    deal_id: 7,
    related: { type: 'deal', id: 7, name: 'Website redesign' },
  }

  function show() {
    const saved = fakeServer()
    const onClose = vi.fn()
    renderInApp(<ActivityDialog open onClose={onClose} activity={CALL} />)
    const user = userEvent.setup()
    return {
      saved,
      user,
      save: async () => {
        await user.click(screen.getByRole('button', { name: 'Save' }))
        await waitFor(() => expect(onClose).toHaveBeenCalled())
      },
    }
  }

  it('saves only what changed, so a time left alone keeps its seconds', async () => {
    const { saved, user, save } = show()
    expect(when()).toHaveValue('2026-12-10T10:20')
    await user.click(screen.getByRole('radio', { name: 'Email' }))
    await save()
    expect(saved).toEqual([{ call: 'PATCH /activities/9', body: { type: 'email' } }])
  })

  it('takes Done away with the follow-up date, so a later date starts a new follow-up', async () => {
    const { saved, save } = show()
    fireEvent.change(followUpDate(), { target: { value: '' } })
    await save()
    expect(saved[0].body).toEqual({ follow_up_date: null, follow_up_done: false })
  })
})
