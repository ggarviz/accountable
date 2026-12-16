import { useState } from 'react'
import { RadioGroup } from 'radix-ui'

import { Input } from '@/components/ui/input'
import { CHOICES, chooseRange, problemWith, type Choice, type Months, type Range } from './range'

type Props = { range: Range; onChange: (range: Range) => void }

/** The range the results are for: three usual ones, or from one month to another (DASH-2). */
export function DateRange({ range, onChange }: Props) {
  return (
    <div className="flex flex-wrap items-start justify-end gap-x-4 gap-y-2">
      {range.choice === 'custom' && <CustomMonths shown={range} onChange={onChange} />}
      <RadioGroup.Root
        aria-label="Date range"
        orientation="horizontal"
        className="flex gap-0.5 rounded-[14px] bg-panel p-1 shadow-soft"
        value={range.choice}
        onValueChange={(choice) => onChange(chooseRange(choice as Choice, range))}
      >
        {CHOICES.map(({ id, label }) => (
          <RadioGroup.Item
            key={id}
            value={id}
            className="h-8.5 rounded-control px-3.5 text-[13.5px] font-medium whitespace-nowrap transition-colors hover:bg-page data-[state=checked]:bg-ink data-[state=checked]:text-white"
          >
            {label}
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
    </div>
  )
}

function CustomMonths({ shown, onChange }: { shown: Months; onChange: Props['onChange'] }) {
  const [months, setMonths] = useState<Months>({ from: shown.from, to: shown.to })
  const [typing, setTyping] = useState(false)
  const problem = problemWith(months)
  // Not about a month that's still being typed.
  const error = problem && !(problem.typing && typing) ? problem.text : undefined

  const box = (end: keyof Months, label: string) => (
    <Input
      type="month"
      min="1900-01"
      max="2099-12"
      aria-label={label}
      aria-invalid={error !== undefined}
      aria-describedby={error && 'range-error'}
      className="num w-44"
      value={months[end]}
      onBlur={() => setTyping(false)}
      onChange={(event) => {
        const next = { ...months, [end]: event.target.value }
        setMonths(next)
        setTyping(true)
        if (!problemWith(next)) onChange({ choice: 'custom', ...next })
      }}
    />
  )

  return (
    <div>
      <div className="flex items-center gap-2">
        {box('from', 'First month')}
        <span className="text-muted-ink">to</span>
        {box('to', 'Last month')}
      </div>
      {error && (
        <p id="range-error" role="alert" className="mt-1 text-xs/5 font-medium text-raspberry-ink">
          {error}
        </p>
      )}
    </div>
  )
}
