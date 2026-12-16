import { useState } from 'react'

/**
 * Whether a dialog is open, and the record it's about.
 *
 * The record stays after the dialog closes, so its text doesn't vanish while the dialog fades out.
 */
export function useRecordDialog<T>() {
  const [state, setState] = useState<{ open: boolean; record?: T }>({ open: false })
  return {
    ...state,
    /** Open it for a record, or with none for a new one. */
    show: (record?: T) => setState({ open: true, record }),
    close: () => setState((current) => ({ ...current, open: false })),
  }
}
