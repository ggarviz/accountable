import type { ReactNode } from 'react'

/**
 * The keys, at the bottom of the screen while a card moves with the keyboard (5.4).
 *
 * Hidden from screen readers, which hear the same with every card (announcements.ts).
 */
export function KeyHint({ name }: { name: string }) {
  return (
    <div
      aria-hidden
      className="fixed bottom-[18px] left-1/2 z-30 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-3.5 rounded-card bg-ink px-4 py-2.5 text-[13px] whitespace-nowrap text-mist shadow-float"
    >
      <span className="truncate font-semibold text-white">Moving {name}</span>
      <Keys keys={['←', '→']}>stage</Keys>
      <Keys keys={['↑', '↓']}>place</Keys>
      <Keys keys={['Space']}>drop</Keys>
      <Keys keys={['Esc']}>cancel</Keys>
    </div>
  )
}

function Keys({ keys, children }: { keys: string[]; children: ReactNode }) {
  return (
    <span className="inline-flex items-center gap-[5px]">
      {keys.map((key) => (
        <kbd key={key} className="rounded-md bg-mist/16 px-1.5 py-0.5 font-mono text-xs font-medium">
          {key}
        </kbd>
      ))}
      {children}
    </span>
  )
}
