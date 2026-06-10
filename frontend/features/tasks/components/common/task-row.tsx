"use client"

import * as React from "react"
import Link from "next/link"
import { Check, Pencil, Trash2 } from "lucide-react"
import { TASK_STATUS, type Task } from "@/lib/contract"
import { Button } from "@/components/ui/button"
import { TaskStatusBadge } from "./task-status-badge"
import { TaskPriorityBadge } from "./task-priority-badge"
import { formatDueDate } from "../../utils/format"

interface TaskRowProps {
  task: Task
  onComplete: (task: Task) => void
  onDelete: (task: Task) => void
}

export function TaskRow({ task, onComplete, onDelete }: TaskRowProps) {
  const isDone = task.status === TASK_STATUS.DONE
  return (
    <li className="bg-card hover:bg-muted/40 group flex flex-col gap-3 rounded-lg border p-4 transition-colors sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 flex-col gap-1.5">
        <div className="flex items-center gap-2">
          <Link
            href={`/tasks/${task.id}/edit`}
            className={`truncate text-sm font-medium hover:underline ${isDone ? "text-muted-foreground line-through" : ""}`}
          >
            {task.title}
          </Link>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <TaskStatusBadge status={task.status} />
          <TaskPriorityBadge priority={task.priority} />
          <span className="text-muted-foreground text-xs">
            Due {formatDueDate(task.dueDate)}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1">
        {!isDone && (
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="Mark as done"
            onClick={() => onComplete(task)}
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
