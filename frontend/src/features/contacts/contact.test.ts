import { describe, expect, it, test } from 'vitest'

import { compareNames, describeContactDelete, fullName } from './contact'

describe('F-5: contact names (CON-2)', () => {
  it('joins the first and last name, or shows the first name alone', () => {
    expect(fullName({ first_name: 'Maria', last_name: 'Chen' })).toBe('Maria Chen')
    expect(fullName({ first_name: 'Rosa', last_name: null })).toBe('Rosa')
  })

  it('sorts by last name, then first name, and by the first name of a contact with no last name', () => {
    const contacts = [
      { first_name: 'Tessa', last_name: 'Morgan' },
      { first_name: 'Ruth', last_name: 'Carter' },
      { first_name: 'Rosa', last_name: null },
      { first_name: 'ben', last_name: 'carter' },
      { first_name: 'Aisha', last_name: 'Patel' },
      { first_name: 'Elena', last_name: 'Rossi' },
    ]
    expect(contacts.toSorted(compareNames).map(fullName)).toEqual([
      'ben carter',
      'Ruth Carter',
      'Tessa Morgan',
      'Aisha Patel',
      'Rosa',
      'Elena Rossi',
    ])
  })
})

describe('F-7: the text for deleting a contact (DEL-1)', () => {
  const deals = 'with Maria Chen as main contact will stay, with no main contact.'
  test.each([
    [2, 5, `The 2 deals ${deals} The 5 activities logged on Maria Chen will be deleted. This can't be undone.`],
    [1, 1, `The 1 deal ${deals} The 1 activity logged on Maria Chen will be deleted. This can't be undone.`],
    [2, 0, `The 2 deals ${deals} This can't be undone.`],
    [0, 5, "The 5 activities logged on Maria Chen will be deleted. This can't be undone."],
    [0, 0, "This can't be undone."],
  ])('with %i deals and %i activities', (deal_count, activity_count, text) => {
    expect(describeContactDelete('Maria Chen', { deal_count, activity_count })).toBe(text)
  })
})
