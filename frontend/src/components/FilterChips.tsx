import { RadioGroup } from 'radix-ui'

export type Chip = { value: string; label: string; count?: number }

type Props = {
  /** What the chips filter by, for screen readers. */
  label: string
  chips: Chip[]
  value: string
  onChange: (value: string) => void
}

/** A row of choices acting as one group, moved through with the arrow keys (5.5). */
export function FilterChips({ label, chips, value, onChange }: Props) {
  return (
    <RadioGroup.Root
      aria-label={label}
      orientation="horizontal"
      className="flex flex-wrap gap-1.5"
      value={value}
      onValueChange={onChange}
    >
      {chips.map((chip) => (
        <RadioGroup.Item
          key={chip.value}
          value={chip.value}
          className="inline-flex h-8 items-center gap-1.5 rounded-full bg-page px-3 text-[13px] font-medium text-ink transition-colors hover:bg-lane data-[state=checked]:bg-ink data-[state=checked]:text-white"
        >
          {chip.label}
          {chip.count !== undefined && <span className="num text-xs">{chip.count}</span>}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  )
}
