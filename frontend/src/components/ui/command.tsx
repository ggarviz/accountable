import type * as React from 'react'
import { cn } from 'cn'
import { Command as CommandPrimitive } from 'cmdk'
import { SearchIcon } from 'lucide-react'

import { floatingItemClass } from '@/components/ui/popover'

function Command({ className, ...props }: React.ComponentProps<typeof CommandPrimitive>) {
  return <CommandPrimitive className={cn('flex w-full flex-col overflow-hidden', className)} {...props} />
}

function CommandInput({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Input>) {
  return (
    <div className="m-1 flex items-center gap-2 rounded-lg bg-page px-2.5">
      <SearchIcon className="size-4 shrink-0 text-muted-ink" />
      <CommandPrimitive.Input className={cn('h-9 w-full bg-transparent outline-none', className)} {...props} />
    </div>
  )
}

function CommandList({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.List>) {
  return (
    <CommandPrimitive.List
      className={cn('max-h-64 scroll-py-1 overflow-x-hidden overflow-y-auto p-1', className)}
      {...props}
    />
  )
}

function CommandEmpty(props: React.ComponentProps<typeof CommandPrimitive.Empty>) {
  return <CommandPrimitive.Empty className="px-2 py-4 text-center text-muted-ink" {...props} />
}

function CommandItem({ className, ...props }: React.ComponentProps<typeof CommandPrimitive.Item>) {
  return (
    <CommandPrimitive.Item className={cn(floatingItemClass, 'data-[selected=true]:bg-lane', className)} {...props} />
  )
}

export { Command, CommandEmpty, CommandInput, CommandItem, CommandList }
