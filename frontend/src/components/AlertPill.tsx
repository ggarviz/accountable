import { cn } from 'cn'

/** Marks something past its date: "Late", "Overdue". Solid, so it never looks like a Lost badge (5.2). */
export function AlertPill({ className, children }: { className?: string; children: string }) {
  return (
    <span
      className={cn(
        'inline-block rounded-full bg-raspberry-ink px-[7px] font-sans text-[11px]/[18px] font-semibold normal-nums whitespace-nowrap text-white',
        className,
      )}
    >
      {children}
    </span>
  )
}
