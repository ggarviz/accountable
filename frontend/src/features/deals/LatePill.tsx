/** Marks an open deal past its close date. Solid, so it never looks like a Lost badge (5.2). */
export function LatePill() {
  return (
    <span className="inline-block rounded-full bg-raspberry-ink px-[7px] font-sans text-[11px]/[18px] font-semibold text-white">
      Late
    </span>
  )
}
