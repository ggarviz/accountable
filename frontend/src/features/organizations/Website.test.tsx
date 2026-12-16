/** F-25: an organization's website as a link (ORG-4). */

import { render, screen } from '@testing-library/react'
import { expect, it, test } from 'vitest'

import { Website } from './Website'

it('opens a website in a new tab', () => {
  render(<Website href="https://brightline.example/" />)
  const link = screen.getByRole('link', { name: /^brightline\.example/ })
  expect(link).toHaveAttribute('href', 'https://brightline.example/')
  expect(link).toHaveAttribute('target', '_blank')
  expect(link).toHaveAttribute('rel', 'noreferrer')
})

// The backend keeps any address that has a scheme, so this is what stops one that runs a script.
test.each(['javascript://brightline.example/%0aalert(1)', 'file:///C:/notes.txt'])('shows %s as text only', (href) => {
  render(<Website href={href} />)
  expect(screen.getByText(href)).toBeVisible()
  expect(screen.queryByRole('link')).not.toBeInTheDocument()
})
