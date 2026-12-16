import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { api } from '@/lib/api'
import { queryKeys } from '@/lib/queryKeys'

type Props<Impact> = {
  open: boolean
  onClose: () => void
  /** "Delete Brightline Logistics?" */
  title: string
  /** The address of the counts the text needs: "/organizations/1/delete-impact". */
  impactPath: string
  /** What happens to the linked records, from those counts. */
  describe: (impact: Impact) => string
  /** The action, named on its button: "Delete organization". */
  confirmLabel: string
  onConfirm: () => Promise<void>
}

/** Asks before a delete, saying exactly what will happen to the linked records (DEL-1). */
export function DeleteDialog<Impact>(props: Props<Impact>) {
  return (
    <AlertDialog open={props.open} onOpenChange={(next) => !next && props.onClose()}>
      <AlertDialogContent>
        <Content {...props} />
      </AlertDialogContent>
    </AlertDialog>
  )
}

function Content<Impact>({ open, onClose, title, impactPath, describe, confirmLabel, onConfirm }: Props<Impact>) {
  const [state, setState] = useState<'asking' | 'deleting' | 'failed'>('asking')
  const impact = useQuery({
    queryKey: queryKeys.deleteImpact(impactPath),
    queryFn: () => api.get<Impact>(impactPath),
    enabled: open,
    // Always the numbers of this moment, never those of an earlier time the dialog was open.
    gcTime: 0,
    refetchOnWindowFocus: false,
  })

  async function confirm() {
    setState('deleting')
    try {
      await onConfirm()
      onClose()
    } catch {
      setState('failed')
    }
  }

  return (
    <>
      <AlertDialogTitle>{title}</AlertDialogTitle>
      <AlertDialogDescription asChild>
        <div aria-live="polite">
          {impact.data !== undefined && <p>{describe(impact.data)}</p>}
          {impact.isPending && <Skeleton className="h-5 w-4/5" />}
          {impact.isError && <p>Couldn't check what this will change. Close this and try again.</p>}
        </div>
      </AlertDialogDescription>
      {state === 'failed' && (
        <p role="alert" className="mt-3 font-medium text-raspberry-ink">
          Couldn't delete. Try again.
        </p>
      )}
      <AlertDialogFooter>
        <AlertDialogCancel>Cancel</AlertDialogCancel>
        <Button
          variant="destructive"
          disabled={impact.data === undefined || state === 'deleting'}
          onClick={confirm}
        >
          {confirmLabel}
        </Button>
      </AlertDialogFooter>
    </>
  )
}
