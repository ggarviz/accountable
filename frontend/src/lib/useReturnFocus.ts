import { useRef } from 'react'

/**
 * Gives the focus back to the control that opened a dialog (A11Y-3).
 *
 * Radix only does this for a dialog with a trigger of its own, and ours open from table rows and
 * menus. A card that changed column is a new element with the same id, so the focus goes to that. When
 * the control is gone, because its row was deleted, the focus goes to the main area.
 */
export function useReturnFocus() {
  const opener = useRef<Element | null>(null)
  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement
    },
    onCloseAutoFocus: (event: Event) => {
      event.preventDefault()
      const control = opener.current?.isConnected ? opener.current : document.getElementById(opener.current?.id ?? '')
      const target = control ?? document.getElementById('main')
      if (target instanceof HTMLElement) target.focus()
    },
  }
}
