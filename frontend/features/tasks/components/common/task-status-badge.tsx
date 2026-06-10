import { TASK_STATUS, type TaskStatus } from "@/lib/contract"
import { Badge } from "@/components/ui/badge"
import { STATUS_LABEL } from "../../utils/format"

const STATUS_TONE = {
  [TASK_STATUS.TODO]: "muted",
  [TASK_STATUS.IN_PROGRESS]: "info",
  [TASK_STATUS.DONE]: "success",
} as const

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
}
