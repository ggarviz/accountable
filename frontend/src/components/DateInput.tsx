import type * as React from 'react'

import { Input } from '@/components/ui/input'

/**
 * The browser's own box for a date, or for a date and time with `withTime`.
 *
 * It shows the date the computer's way, such as 15/01/2027, so its field's hint says it the app's way.
 * Without a latest date, Chrome takes years of five and six digits, which aren't dates the app can read.
 */
export function DateInput({ withTime = false, ...props }: React.ComponentProps<'input'> & { withTime?: boolean }) {
  return withTime ? (
    <Input type="datetime-local" max="9999-12-31T23:59" className="num" {...props} />
  ) : (
    <Input type="date" max="9999-12-31" className="num" {...props} />
  )
}
