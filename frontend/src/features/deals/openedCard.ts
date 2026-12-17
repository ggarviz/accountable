let openedId: number | null = null

/** Keeps the deal whose page is opened or left, so that the pipeline can put the focus on its card (PIPE-5). */
export function rememberOpened(dealId: number): void {
  openedId = dealId
}

/** The deal last kept, once: the next time there is none. */
export function takeOpened(): number | null {
  const id = openedId
  openedId = null
  return id
}
