"use client"

import * as React from "react"
import {
  TASK_ACTIVITY_ACTION,
  type TaskActivity,
  type TaskActivityAction,
} from "@/lib/contract"
import { ApiClientError } from "@/lib/api-client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { listActivitiesApi } from "../../services/tasks-api"
import { formatRelative } from "../../utils/format"

const ACTION_LABEL: Record<TaskActivityAction, string> = {
  [TASK_ACTIVITY_ACTION.CREATED]: "created the task",
  [TASK_ACTIVITY_ACTION.UPDATED]: "updated the task",
  [TASK_ACTIVITY_ACTION.STATUS_CHANGED]: "changed the status",
  [TASK_ACTIVITY_ACTION.DELETED]: "deleted the task",
}

interface TaskActivityLogProps {
  taskId: string
}

export function TaskActivityLog({ taskId }: TaskActivityLogProps) {
  const { token } = useAuth()
  const [activities, setActivities] = React.useState<TaskActivity[] | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    if (!token) return
    let cancelled = false
    listActivitiesApi({ token, id: taskId })
      .then((res) => {
        if (cancelled) return
        setActivities(res)
      })
      .catch((err: unknown) => {
        if (cancelled) return
        setError(err instanceof ApiClientError ? err.message : "Failed to load activity")
      })
    return () => {
      cancelled = true
    }
  }, [taskId, token])

  return (
    <Card>
      <CardHeader>
        <CardTitle>Activity</CardTitle>
        <CardDescription>Changes made to this task.</CardDescription>
      </CardHeader>
      <CardContent>
        {error ? (
          <p role="alert" className="text-destructive text-sm">
            {error}
          </p>
        ) : activities === null ? (
          <p className="text-muted-foreground text-sm">Loading…</p>
        ) : activities.length === 0 ? (
          <p className="text-muted-foreground text-sm">No activity yet.</p>
        ) : (
          <ol className="flex flex-col gap-3">
            {activities.map((entry) => (
              <li key={entry.id} className="flex flex-col gap-1 text-sm">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-medium">{ACTION_LABEL[entry.action]}</span>
                  <time className="text-muted-foreground text-xs">
                    {formatRelative(entry.createdAt)}
                  </time>
                </div>
                {entry.changes && Object.keys(entry.changes).length > 0 && (
                  <ul className="text-muted-foreground flex flex-col gap-0.5 text-xs">
                    {Object.entries(entry.changes).map(([field, change]) => (
                      <li key={field}>
                        <span className="font-mono">{field}</span>:{" "}
                        <span className="line-through">{stringify(change.from)}</span>{" "}
                        → <span className="text-foreground">{stringify(change.to)}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        )}
      </CardContent>
    </Card>
  )
}

function stringify(value: unknown): string {
  if (value === null || value === undefined) return "—"
  if (typeof value === "string") return value === "" ? "—" : value
  return JSON.stringify(value)
}
