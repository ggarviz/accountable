import { useRef } from 'react'

/**
 * Gives the focus back to the control that opened a dialog (A11Y-3).
 *
 * Radix only does this for a dialog with a trigger of its own, and ours open from table rows and
 * menus. When the control is gone, because its row was deleted, the focus goes to the main area.
 */
export function useReturnFocus() {
  const opener = useRef<Element | null>(null)
  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault()
      const target = opener.current?.isConnected ? opener.current : document.getElementById('main')
      if (target instanceof HTMLElement) target.focus()
    },
  }
}
