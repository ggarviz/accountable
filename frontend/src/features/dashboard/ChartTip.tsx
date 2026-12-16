/** A white panel with a point's figures (5.6), the same on every chart. */
export const tipClass = 'rounded-control bg-panel px-3 py-2.5 text-[13px]/[18px] text-ink shadow-float'

type Props = { title: string; figures: { label: string; value: string; color?: string }[] }

/** What a tooltip says: the month or stage, and its figures, each with its color on the chart. */
export function ChartTip({ title, figures }: Props) {
  return (
    <>
      <p className="mb-1 font-semibold">{title}</p>
      {figures.map(({ label, value, color }) => (
        <p key={label} className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-muted-ink">
            {color && <Key color={color} />}
            {label}
          </span>
          <span className="num text-[12.5px] font-medium">{value}</span>
        </p>
      ))}
    </>
  )
}

/** The dot that ties a label to its color on a chart. */
export function Key({ color }: { color: string }) {
  return <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
}
