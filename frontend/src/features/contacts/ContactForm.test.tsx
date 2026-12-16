/** F-18: the contact form's checks (CON-5, FMT-5). */

import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, it, vi } from 'vitest'

import { fakeServer, renderInApp } from '@/test/app'
import { ContactForm } from './ContactForm'

const EMAIL_ERROR = 'Enter an email address like name@example.com.'

it('refuses an email that does not look like one, and says so under the field', async () => {
  const saved = fakeServer()
  renderInApp(<ContactForm open onClose={() => {}} />)
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('First name'), 'Maria')
  await user.type(screen.getByLabelText('Email'), 'maria at example')
  await user.click(screen.getByRole('button', { name: 'Save' }))

  expect(await screen.findByText(EMAIL_ERROR)).toBeVisible()
  expect(screen.getByLabelText('Email')).toHaveAccessibleDescription(EMAIL_ERROR)
  expect(screen.getByLabelText('Email')).toBeInvalid()
  expect(saved).toEqual([])
})

it('accepts an empty email and any text as a phone', async () => {
  const saved = fakeServer()
  const onClose = vi.fn()
  renderInApp(<ContactForm open onClose={onClose} />)
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('First name'), ' Maria ')
  await user.type(screen.getByLabelText('Phone'), 'ask for ext. 12')
  await user.click(screen.getByRole('button', { name: 'Save' }))

  await waitFor(() => expect(onClose).toHaveBeenCalled())
  expect(saved).toEqual([
    {
      call: 'POST /contacts',
      body: {
        first_name: 'Maria',
        last_name: null,
        email: null,
        phone: 'ask for ext. 12',
        job_title: null,
        organization_id: null,
        status: 'lead',
      },
    },
  ])
})

it('asks for a first name', async () => {
  fakeServer()
  renderInApp(<ContactForm open onClose={() => {}} />)
  await userEvent.click(screen.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText('Enter a first name.')).toBeVisible()
})

it("shows the server's own problem under its field", async () => {
  fakeServer({
    'POST /contacts': { status: 422, body: { detail: [{ loc: ['body', 'phone'], msg: 'Too long' }] } },
  })
  renderInApp(<ContactForm open onClose={() => {}} />)
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('First name'), 'Maria')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  expect(await screen.findByText('Too long')).toBeVisible()
  expect(screen.getByLabelText('Phone')).toHaveAccessibleDescription('Too long')
})
