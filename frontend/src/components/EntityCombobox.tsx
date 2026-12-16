import { useState } from 'react'
import { cn } from 'cn'
import { CheckIcon, ChevronsUpDownIcon } from 'lucide-react'

import { Command, CommandEmpty, CommandInput, CommandItem, CommandList } from '@/components/ui/command'
import { controlClass } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'

export type EntityOption = {
  id: number
  label: string
  /** A second line that tells two records apart, such as a contact's organization. */
  detail?: string | null
}

type Props = {
  value: number | null
  onChange: (id: number | null) => void
  /** Undefined while they load. */
  options: EntityOption[] | undefined
  /** The choice of no record: "No organization". */
  noneLabel: string
  /** "Search organizations" */
  searchLabel: string
  id?: string
  'aria-invalid'?: boolean
  'aria-describedby'?: string
}

const NONE = 'none'

/** Picks a record from a searchable list. */
export function EntityCombobox({ value, onChange, options, noneLabel, searchLabel, ...control }: Props) {
  const [open, setOpen] = useState(false)
  const selected = options?.find((option) => option.id === value)
  const label = value === null ? noneLabel : (selected?.label ?? 'Loading…')

  function choose(id: number | null) {
    onChange(id)
    setOpen(false)
  }

  return (
    // Modal, or the list can't be scrolled with the wheel while it's inside a dialog.
    <Popover open={open} onOpenChange={setOpen} modal>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          className={cn(controlClass, 'flex h-10 items-center justify-between gap-2 text-left')}
          {...control}
        >
          <span className={cn('truncate', value === null && 'text-muted-ink')}>{label}</span>
          <ChevronsUpDownIcon aria-hidden className="size-4 shrink-0 text-muted-ink" />
        </button>
      </PopoverTrigger>
      <PopoverContent aria-label={searchLabel} className="w-(--radix-popover-trigger-width) min-w-64 p-0">
        <Command
          label={searchLabel}
          defaultValue={value === null ? NONE : String(value)}
          filter={(_, search, keywords = []) =>
            keywords.join(' ').toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0
          }
        >
          <CommandInput placeholder={searchLabel} />
          <CommandList label={searchLabel}>
            <CommandEmpty>No matches.</CommandEmpty>
            <CommandItem value={NONE} keywords={[noneLabel]} onSelect={() => choose(null)}>
              <span className="text-muted-ink">{noneLabel}</span>
              {value === null && <CheckIcon className="ml-auto text-sea-ink" />}
            </CommandItem>
            {options?.map((option) => (
              <CommandItem
                key={option.id}
                value={String(option.id)}
                keywords={[option.label, option.detail ?? '']}
                onSelect={() => choose(option.id)}
              >
                <span className="min-w-0">
                  <span className="block truncate">{option.label}</span>
                  {option.detail && <span className="block truncate text-xs text-muted-ink">{option.detail}</span>}
                </span>
                {option.id === value && <CheckIcon className="ml-auto text-sea-ink" />}
              </CommandItem>
            ))}
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  )
}
