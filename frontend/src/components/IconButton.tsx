import type { LucideIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'

type Props = {
  icon: LucideIcon
  /** The accessible name, which says what it acts on: "Edit Acme Corp" (A11Y-4). */
  name: string
  /** The short text in the tooltip: "Edit". */
  tooltip: string
  onClick: () => void
}

export function IconButton({ icon: Icon, name, tooltip, onClick }: Props) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={name} onClick={onClick}>
          <Icon />
        </Button>
      </TooltipTrigger>
      <TooltipContent>{tooltip}</TooltipContent>
    </Tooltip>
  )
}
