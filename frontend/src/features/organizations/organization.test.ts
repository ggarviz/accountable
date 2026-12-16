import { describe, expect, it, test } from 'vitest'

import { describeOrganizationDelete, shortWebsite } from './organization'

describe('F-7: the text for deleting an organization (DEL-1)', () => {
  test.each([
    [4, 3, "Its 4 contacts and 3 deals will stay, with no organization. This can't be undone."],
    [1, 1, "Its 1 contact and 1 deal will stay, with no organization. This can't be undone."],
    [2, 0, "Its 2 contacts will stay, with no organization. This can't be undone."],
    [0, 1, "Its 1 deal will stay, with no organization. This can't be undone."],
    [0, 0, "This can't be undone."],
  ])('with %i contacts and %i deals', (contact_count, deal_count, text) => {
    expect(describeOrganizationDelete({ contact_count, deal_count })).toBe(text)
  })
})

it('shows a website without https:// or a last slash', () => {
  expect(shortWebsite('https://brightline.example/')).toBe('brightline.example')
})
