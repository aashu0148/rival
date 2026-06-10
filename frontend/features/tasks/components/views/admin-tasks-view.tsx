"use client"

import * as React from "react"
import {
  PAGE_SIZE_DEFAULT,
  USER_ROLE,
  type ListTasksQuery,
} from "@/lib/contract"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { useAdminTasksQuery } from "../../hooks/use-admin-tasks-query"
import { useTasksStream } from "../../hooks/use-tasks-stream"
import { useDebouncedValue } from "../../hooks/use-debounced-value"
import { TaskListControls, type TaskListControlsValue } from "../common/task-list-controls"
import { TaskStatusBadge } from "../common/task-status-badge"
import { TaskPriorityBadge } from "../common/task-priority-badge"
import { formatDueDate } from "../../utils/format"

const INITIAL_CONTROLS: TaskListControlsValue = {
  status: "",
  search: "",
  sortBy: "createdAt",
  sortOrder: "desc",
}

export function AdminTasksView() {
  const { token, user } = useAuth()
  const [controls, setControls] = React.useState<TaskListControlsValue>(INITIAL_CONTROLS)
  const [page, setPage] = React.useState(1)
  const debouncedSearch = useDebouncedValue(controls.search.trim(), 250)

  React.useEffect(() => {
    setPage(1)
  }, [controls.status, debouncedSearch, controls.sortBy, controls.sortOrder])

  const query = React.useMemo<Partial<ListTasksQuery>>(
    () => ({
      status: controls.status || undefined,
      search: debouncedSearch || undefined,
      sortBy: controls.sortBy,
      sortOrder: controls.sortOrder,
      page,
      pageSize: PAGE_SIZE_DEFAULT,
    }),
    [controls, debouncedSearch, page],
  )

  const isAdmin = user?.role === USER_ROLE.ADMIN
  const { result, isLoading, error, refresh } = useAdminTasksQuery({
    token: isAdmin ? token : null,
    query,
  })

  useTasksStream({
    token: isAdmin ? token : null,
    onEvent: React.useCallback(() => refresh(), [refresh]),
  })

  if (!isAdmin) {
    return (
      <p className="text-muted-foreground text-sm">
        You don&apos;t have access to this page.
      </p>
    )
  }

  const items = result?.items ?? []
  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h1 className="text-xl font-semibold tracking-tight">All tasks</h1>
        <p className="text-muted-foreground text-xs">
          {result ? `${result.total} tasks across all users` : "Tasks across all users"}
        </p>
      </div>

      <TaskListControls value={controls} onChange={setControls} />

      {error ? (
        <div className="bg-destructive/5 text-destructive flex items-start gap-3 rounded-lg border border-dashed p-6 text-sm">
          <p className="flex-1">{error}</p>
          <Button size="sm" variant="outline" onClick={refresh}>
            Try again
          </Button>
        </div>
      ) : isLoading && !result ? (
        <ul className="flex flex-col gap-2" aria-busy="true">
          {[0, 1, 2, 3].map((i) => (
            <li
              key={i}
              className="bg-muted/40 h-[68px] animate-pulse rounded-lg border"
            />
          ))}
        </ul>
      ) : items.length === 0 ? (
        <p className="text-muted-foreground bg-muted/30 rounded-lg border border-dashed p-10 text-center text-sm">
          No tasks found.
        </p>
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {items.map((task) => (
              <li
                key={task.id}
                className="bg-card flex flex-col gap-2 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span className="truncate text-sm font-medium">{task.title}</span>
                  <span className="text-muted-foreground font-mono text-xs">
                    {task.userEmail}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <TaskStatusBadge status={task.status} />
                  <TaskPriorityBadge priority={task.priority} />
                  <span className="text-muted-foreground text-xs">
                    Due {formatDueDate(task.dueDate)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
          {totalPages > 1 && (
            <div className="flex items-center justify-end gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </Button>
              <span className="text-muted-foreground px-2 text-xs">
                Page {page} of {totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  )
}
