"use client"

import * as React from "react"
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
import { CreateTaskDialog } from "../common/create-task-dialog"

const INITIAL_CONTROLS: TaskListControlsValue = {
  status: "",
  search: "",
  sortBy: "createdAt",
  sortOrder: "desc",
}

export function TaskListView() {
  const { token, user } = useAuth()
  const [controls, setControls] = React.useState<TaskListControlsValue>(INITIAL_CONTROLS)
  const [page, setPage] = React.useState(1)
  const debouncedSearch = useDebouncedValue(controls.search.trim(), 250)
  const [actionError, setActionError] = React.useState<string | null>(null)
  const [isCreateOpen, setIsCreateOpen] = React.useState(false)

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
  const greeting = greetingFor(new Date())
  const firstName = user?.email.split("@")[0] ?? "there"

  return (
    <section className="flex flex-col gap-6">
      <header className="flex flex-col gap-1">
        <p className="text-muted-foreground text-xs tracking-wider uppercase">
          {greeting}
        </p>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Hi <span className="font-mono">{firstName}</span>
            </h1>
            <p className="text-muted-foreground mt-0.5 text-sm">
              {result === null
                ? "Loading your tasks…"
                : describeOverview(result.total, items, controls.status, debouncedSearch)}
            </p>
          </div>
          <Button onClick={() => setIsCreateOpen(true)}>
            <Plus /> New task
          </Button>
        </div>
      </header>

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
        <EmptyState
          search={debouncedSearch}
          status={controls.status}
          onCreate={() => setIsCreateOpen(true)}
        />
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

      <CreateTaskDialog open={isCreateOpen} onOpenChange={setIsCreateOpen} onCreated={refresh} />
    </section>
  )
}

function greetingFor(now: Date): string {
  const h = now.getHours()
  if (h < 5) return "Late night"
  if (h < 12) return "Good morning"
  if (h < 17) return "Good afternoon"
  if (h < 21) return "Good evening"
  return "Winding down"
}

function describeOverview(
  total: number,
  items: Task[],
  status: TaskListControlsValue["status"],
  search: string,
): string {
  if (search) return `${total} ${total === 1 ? "match" : "matches"} for "${search}"`
  if (status) return `${total} ${total === 1 ? "task" : "tasks"} with this status`
  if (total === 0) return "Your day is clear."
  const open = items.filter((t) => t.status !== TASK_STATUS.DONE).length
  if (open === 0) return `${total} ${total === 1 ? "task" : "tasks"} — all done`
  return `${open} open · ${total} total`
}

function LoadingState() {
  return (
    <ul className="flex flex-col gap-2" aria-busy="true">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="bg-muted/40 h-[72px] animate-pulse rounded-md border"
        />
      ))}
    </ul>
  )
}

function ErrorState({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="bg-destructive/5 text-destructive flex flex-col items-start gap-2 rounded-md border border-dashed p-6 text-sm">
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
  onCreate,
}: {
  search: string
  status: TaskListControlsValue["status"]
  onCreate: () => void
}) {
  const filtered = Boolean(search || status)
  return (
    <div className="text-muted-foreground bg-muted/20 flex flex-col items-center gap-2 rounded-md border border-dashed p-10 text-center text-sm">
      <p className="text-foreground font-medium">
        {filtered ? "No tasks match your filters" : "Nothing on your plate"}
      </p>
      <p>
        {filtered
          ? "Try clearing your search or status filter."
          : "Add a task to get started."}
      </p>
      {!filtered && (
        <Button className="mt-2" onClick={onCreate}>
          <Plus /> Add your first task
        </Button>
      )}
    </div>
  )
}
