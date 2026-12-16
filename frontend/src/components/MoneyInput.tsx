import type * as React from 'react'

import { Input } from '@/components/ui/input'

/** An amount in US dollars, typed as 1234.56 or 1,234.56. `parseMoney` in lib/format.ts reads it. */
export function MoneyInput(props: React.ComponentProps<'input'>) {
  return (
    <div className="relative">
      <span aria-hidden className="num pointer-events-none absolute top-2.5 left-3 text-muted-ink">
        $
      </span>
      <Input inputMode="decimal" autoComplete="off" className="num pl-7" {...props} />
    </div>
  )
}
