"use client"

import * as React from "react"
import Link from "next/link"
import { Check, Pencil, Trash2 } from "lucide-react"
import { TASK_STATUS, type Task } from "@/lib/contract"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { TaskStatusBadge } from "./task-status-badge"
import { TaskPriorityBadge } from "./task-priority-badge"
import { formatDueDate } from "../../utils/format"

interface TaskRowProps {
  task: Task
  onComplete: (task: Task) => void
  onDelete: (task: Task) => void
}

const PRIORITY_STRIPE = {
  high: "bg-priority-high",
  medium: "bg-priority-medium",
  low: "bg-priority-low",
} as const

export function TaskRow({ task, onComplete, onDelete }: TaskRowProps) {
  const isDone = task.status === TASK_STATUS.DONE
  const dueSoon = !isDone && isPastOrToday(task.dueDate)

  return (
    <li
      className={cn(
        "bg-card hover:bg-muted/30 group relative flex flex-col gap-3 overflow-hidden rounded-md border px-4 py-3 pl-5 transition-colors sm:flex-row sm:items-center sm:gap-4",
        isDone && "opacity-70",
      )}
    >
      <span
        className={cn(
          "absolute top-0 left-0 h-full w-[3px]",
          PRIORITY_STRIPE[task.priority],
        )}
        aria-hidden
      />

      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          href={`/tasks/${task.id}/edit`}
          className={cn(
            "max-w-full truncate text-sm font-medium leading-tight hover:underline",
            isDone && "text-muted-foreground line-through",
          )}
        >
          {task.title}
        </Link>
        {task.description && (
          <p className="text-muted-foreground line-clamp-1 text-xs">
            {task.description}
          </p>
        )}
        <div className="flex flex-wrap items-center gap-1.5 pt-1">
          <TaskStatusBadge status={task.status} />
          <TaskPriorityBadge priority={task.priority} />
          {task.dueDate && (
            <span
              className={cn(
                "rounded-md px-2 py-0.5 text-xs",
                dueSoon
                  ? "bg-destructive/10 text-destructive"
                  : "bg-muted text-muted-foreground",
              )}
            >
              Due {formatDueDate(task.dueDate)}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-0.5 sm:opacity-0 sm:transition-opacity sm:group-hover:opacity-100 sm:focus-within:opacity-100">
        {!isDone && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Mark as done"
            onClick={() => onComplete(task)}
            className="hover:text-brand"
          >
            <Check />
          </Button>
        )}
        <Button asChild size="icon-sm" variant="ghost" aria-label="Edit task">
          <Link href={`/tasks/${task.id}/edit`}>
            <Pencil />
          </Link>
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label="Delete task"
          onClick={() => onDelete(task)}
        >
          <Trash2 />
        </Button>
      </div>
    </li>
  )
}

function isPastOrToday(iso: string | null): boolean {
  if (!iso) return false
  const due = new Date(iso)
  if (Number.isNaN(due.getTime())) return false
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return due.getTime() < today.getTime() + 24 * 60 * 60 * 1000
}
