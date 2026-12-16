import { expect, test } from 'vitest'

import { describeActivityDelete } from './activity'

test.each([
  ['note', 'Delete this note?'],
  ['call', 'Delete this call?'],
  ['email', 'Delete this email?'],
] as const)('F-7: the text for deleting a %s (DEL-1)', (type, title) => {
  expect(describeActivityDelete(type)).toEqual({ title, text: "This can't be undone." })
})
