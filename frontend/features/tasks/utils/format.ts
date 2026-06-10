import { TASK_STATUS, type TaskPriority, type TaskStatus } from "@/lib/contract"

export const STATUS_LABEL: Record<TaskStatus, string> = {
  [TASK_STATUS.TODO]: "To do",
  [TASK_STATUS.IN_PROGRESS]: "In progress",
  [TASK_STATUS.DONE]: "Done",
}

export const PRIORITY_LABEL: Record<TaskPriority, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
}

export function formatDueDate(value: string | null): string {
  if (!value) return "—"
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return "—"
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  })
}

export function formatRelative(value: string): string {
  const ms = new Date(value).getTime() - Date.now()
  const abs = Math.abs(ms)
  const minute = 60_000
  const hour = 60 * minute
  const day = 24 * hour
  if (abs < minute) return "just now"
  if (abs < hour) return `${Math.round(abs / minute)}m ${ms < 0 ? "ago" : "from now"}`
  if (abs < day) return `${Math.round(abs / hour)}h ${ms < 0 ? "ago" : "from now"}`
  return new Date(value).toLocaleString()
}

export function toDateInputValue(iso: string | null | undefined): string {
  if (!iso) return ""
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ""
  const pad = (n: number) => n.toString().padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

export function fromDateInputValue(value: string): string | null {
  if (!value) return null
  const d = new Date(`${value}T00:00:00`)
  if (Number.isNaN(d.getTime())) return null
  return d.toISOString()
}
