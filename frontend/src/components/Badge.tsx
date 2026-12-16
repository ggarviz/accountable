import type { ReactNode } from 'react'

/** A pill with a dot in the color, and the label in Midnight on the tint (5.2). */
export function Badge({ color, tint, children }: { color: string; tint: string; children: ReactNode }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2 text-xs/5 font-medium whitespace-nowrap text-ink"
      style={{ backgroundColor: tint }}
    >
      <span aria-hidden className="size-[7px] rounded-full" style={{ backgroundColor: color }} />
      {children}
    </span>
  )
}
