import { useLayoutEffect } from 'react'

const BOARD = '/pipeline'

let leftId: number | null = null

/**
 * For a deal's page: when it's left straight for the pipeline, keeps the deal, so that the board can put the
 * focus on its card (PIPE-5). That's with the browser's Back, the page's "Back to pipeline" link or the top bar.
 *
 * The cleanup of a layout effect runs before the next page's effects, and by then the address is the next page's.
 */
export function useRememberLeaving(dealId: number): void {
  useLayoutEffect(
    () => () => {
      if (onBoard()) leftId = dealId
    },
    [dealId],
  )
}

/** For the pipeline's page: forgets the deal when the page is left before the board showed it. */
export function useForgetLeaving(): void {
  useLayoutEffect(
    () => () => {
      // Not when React only tries the page's effects again, in development.
      if (!onBoard()) leftId = null
    },
    [],
  )
}

/** For the board: the deal kept, once. The next time there is none. */
export function takeRemembered(): number | null {
  const id = leftId
  leftId = null
  return id
}

function onBoard(): boolean {
  return window.location.pathname === BOARD
}
