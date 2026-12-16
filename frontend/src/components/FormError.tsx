/** A problem with the whole form or dialog, not with one field. */
export function FormError({ children }: { children?: string }) {
  if (!children) return null
  return (
    <p role="alert" className="mt-3 font-medium text-raspberry-ink">
      {children}
    </p>
  )
}
