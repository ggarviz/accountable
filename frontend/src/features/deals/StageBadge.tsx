import { Badge } from '@/components/Badge'
import { stageInfo, type Stage } from './deal'

export function StageBadge({ stage }: { stage: Stage }) {
  const { label, color, tint } = stageInfo(stage)
  return (
    <Badge color={color} tint={tint}>
      {label}
    </Badge>
  )
}
