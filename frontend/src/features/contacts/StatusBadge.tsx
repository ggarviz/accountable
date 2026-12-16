import { Badge } from '@/components/Badge'
import { STATUSES, type Status } from './contact'

export function StatusBadge({ status }: { status: Status }) {
  const { label, color, tint } = STATUSES.find(({ id }) => id === status)!
  return (
    <Badge color={color} tint={tint}>
      {label}
    </Badge>
  )
}
