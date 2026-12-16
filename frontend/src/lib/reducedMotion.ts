/**
 * Whether the computer asks for reduced motion (A11Y-6).
 *
 * Only for animations made by a script. index.css turns off the rest.
 */
export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
