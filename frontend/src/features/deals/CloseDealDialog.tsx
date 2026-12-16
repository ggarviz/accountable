import { useState } from 'react'

import { FormError } from '@/components/FormError'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { describeClosing, stageInfo, type Deal, type Stage } from './deal'

type Props = {
  open: boolean
  /** Closed without moving the deal, or after it moved. */
  onClose: () => void
  deal: Pick<Deal, 'name' | 'main_contact_name' | 'main_contact_is_customer'>
  /** Won or Lost. */
  stage: Stage
  onConfirm: () => Promise<void>
}

/** Asks before a deal moves to Won or Lost, saying what that changes (DEAL-8). */
export function CloseDealDialog(props: Props) {
  return (
    <AlertDialog open={props.open} onOpenChange={(next) => !next && props.onClose()}>
      <AlertDialogContent>
        <Content {...props} />
      </AlertDialogContent>
    </AlertDialog>
  )
}

function Content({ onClose, deal, stage, onConfirm }: Props) {
  const [state, setState] = useState<'asking' | 'moving' | 'failed'>('asking')
  const { label } = stageInfo(stage)

  async function confirm() {
    setState('moving')
    try {
      await onConfirm()
      onClose()
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <AlertDialogTitle>{`Move ${deal.name} to ${label}?`}</AlertDialogTitle>
      <AlertDialogDescription>{describeClosing(deal, stage)}</AlertDialogDescription>
      <FormError>{state === 'failed' ? "Couldn't move the deal. Try again." : undefined}</FormError>
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <Button disabled={state === 'moving'} onClick={confirm}>{`Move to ${label}`}</Button>
      </AlertDialogFooter>
    </>
  )
}
