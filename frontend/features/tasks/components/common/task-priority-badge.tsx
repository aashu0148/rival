import type { TaskPriority } from "@/lib/contract"
import { Badge } from "@/components/ui/badge"
import { PRIORITY_LABEL } from "../../utils/format"

const PRIORITY_TONE = {
  low: "muted",
  medium: "default",
  high: "danger",
} as const

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  return <Badge tone={PRIORITY_TONE[priority]}>{PRIORITY_LABEL[priority]}</Badge>
}
