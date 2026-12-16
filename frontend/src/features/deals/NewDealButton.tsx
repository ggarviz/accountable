import { useState } from 'react'
import { PlusIcon } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { DealForm } from './DealForm'

/** The top bar's button, on every page. */
export function NewDealButton() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <PlusIcon />
        New deal
      </Button>
      <DealForm open={open} onClose={() => setOpen(false)} />
    </>
  )
}
