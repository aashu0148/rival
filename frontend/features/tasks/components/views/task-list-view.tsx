"use client"

import * as React from "react"
import Link from "next/link"
import { Plus } from "lucide-react"
import {
  PAGE_SIZE_DEFAULT,
  TASK_STATUS,
  type ListTasksQuery,
  type Task,
} from "@/lib/contract"
import { Button } from "@/components/ui/button"
import { ApiClientError } from "@/lib/api-client"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { deleteTaskApi, updateTaskApi } from "../../services/tasks-api"
import { useTasksQuery } from "../../hooks/use-tasks-query"
import { useDebouncedValue } from "../../hooks/use-debounced-value"
import { useTasksStream } from "../../hooks/use-tasks-stream"
import { TaskListControls, type TaskListControlsValue } from "../common/task-list-controls"
import { TaskRow } from "../common/task-row"

const INITIAL_CONTROLS: TaskListControlsValue = {
  status: "",
  search: "",
  sortBy: "createdAt",
  sortOrder: "desc",
}

export function TaskListView() {
  const { token } = useAuth()
  const [controls, setControls] = React.useState<TaskListControlsValue>(INITIAL_CONTROLS)
  const [page, setPage] = React.useState(1)
  const debouncedSearch = useDebouncedValue(controls.search.trim(), 250)
  const [actionError, setActionError] = React.useState<string | null>(null)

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

  const { result, isLoading, error, refresh, setResult } = useTasksQuery({ token, query })

  useTasksStream({
    token,
    onEvent: React.useCallback(
      (event) => {
        if (event.type === "task.deleted") {
          setResult((prev) =>
            prev
              ? {
                  ...prev,
                  items: prev.items.filter((t) => t.id !== event.taskId),
                  total: Math.max(0, prev.total - 1),
                }
              : prev,
          )
          return
        }
        if (event.type === "task.updated") {
          setResult((prev) =>
            prev
              ? { ...prev, items: prev.items.map((t) => (t.id === event.task.id ? event.task : t)) }
              : prev,
          )
          return
        }
        if (event.type === "task.created") {
          refresh()
        }
      },
      [setResult, refresh],
    ),
  })

  async function handleComplete(task: Task): Promise<void> {
    if (!token) return
    setActionError(null)
    setResult((prev) =>
      prev
        ? { ...prev, items: prev.items.map((t) => (t.id === task.id ? { ...t, status: TASK_STATUS.DONE } : t)) }
        : prev,
    )
    try {
      await updateTaskApi({ token, id: task.id, patch: { status: TASK_STATUS.DONE } })
    } catch (err) {
      setResult((prev) =>
        prev
          ? { ...prev, items: prev.items.map((t) => (t.id === task.id ? task : t)) }
          : prev,
      )
      setActionError(err instanceof ApiClientError ? err.message : "Could not update task")
    }
  }

  async function handleDelete(task: Task): Promise<void> {
    if (!token) return
    setActionError(null)
    const snapshot = result
    setResult((prev) =>
      prev
        ? { ...prev, items: prev.items.filter((t) => t.id !== task.id), total: Math.max(0, prev.total - 1) }
        : prev,
    )
    try {
      await deleteTaskApi({ token, id: task.id })
    } catch (err) {
      setResult(snapshot)
      setActionError(err instanceof ApiClientError ? err.message : "Could not delete task")
    }
  }

  const totalPages = result ? Math.max(1, Math.ceil(result.total / result.pageSize)) : 1
  const items = result?.items ?? []
  const isEmpty = !isLoading && !error && items.length === 0

  return (
    <section className="flex flex-col gap-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold tracking-tight">Your tasks</h1>
          {result && (
            <p className="text-muted-foreground text-xs">
              {result.total} {result.total === 1 ? "task" : "tasks"}
            </p>
          )}
        </div>
        <Button asChild>
          <Link href="/tasks/new">
            <Plus /> New task
          </Link>
        </Button>
      </div>

      <TaskListControls value={controls} onChange={setControls} />

      {actionError && (
        <p
          role="alert"
          className="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm"
        >
          {actionError}
        </p>
      )}

      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : isLoading && !result ? (
        <LoadingState />
      ) : isEmpty ? (
        <EmptyState search={debouncedSearch} status={controls.status} />
      ) : (
        <>
          <ul className="flex flex-col gap-2">
            {items.map((task) => (
              <TaskRow
                key={task.id}
                task={task}
                onComplete={handleComplete}
                onDelete={handleDelete}
              />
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

function LoadingState() {
  return (
    <ul className="flex flex-col gap-2" aria-busy="true">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="bg-muted/40 h-[68px] animate-pulse rounded-lg border"
        />
      ))}
    </ul>
  )
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="bg-destructive/5 text-destructive flex flex-col items-start gap-2 rounded-lg border border-dashed p-6 text-sm">
      <p>{message}</p>
      <Button size="sm" variant="outline" onClick={onRetry}>
        Try again
      </Button>
    </div>
  )
}

function EmptyState({
  search,
  status,
}: {
  search: string
  status: TaskListControlsValue["status"]
}) {
  const filtered = Boolean(search || status)
  return (
    <div className="text-muted-foreground bg-muted/30 flex flex-col items-center gap-2 rounded-lg border border-dashed p-10 text-center text-sm">
      <p className="font-medium">
        {filtered ? "No tasks match your filters." : "No tasks yet."}
      </p>
      <p>
        {filtered
          ? "Try clearing your search or status filter."
          : "Create your first task to get started."}
      </p>
      {!filtered && (
        <Button asChild className="mt-2">
          <Link href="/tasks/new">Create your first task</Link>
        </Button>
      )}
    </div>
  )
}
