import { AlertPill } from '@/components/AlertPill'
import { formatCount } from '@/lib/format'

/** Marks an open deal past its close date: "Late", or "12 days late" when given the days. */
export function LatePill({ days }: { days?: number }) {
  return <AlertPill>{days === undefined ? 'Late' : `${formatCount(days, 'day', 'days')} late`}</AlertPill>
}
