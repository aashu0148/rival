"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  TASK_STATUS,
  createTaskSchema,
  updateTaskSchema,
  type CreateTaskInput,
  type Task,
  type TaskPriority,
  type TaskStatus,
  type UpdateTaskInput,
} from "@/lib/contract"
import { ApiClientError } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { createTaskApi, deleteTaskApi, getTaskApi, updateTaskApi } from "../../services/tasks-api"
import {
  PRIORITY_LABEL,
  STATUS_LABEL,
  fromDateInputValue,
  toDateInputValue,
} from "../../utils/format"
import { TaskActivityLog } from "../common/task-activity-log"

type FieldErrors = Partial<Record<"title" | "description" | "dueDate", string>>

interface TaskFormValues {
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string
}

const INITIAL_VALUES: TaskFormValues = {
  title: "",
  description: "",
  status: TASK_STATUS.TODO,
  priority: "medium",
  dueDate: "",
}

interface TaskFormViewProps {
  mode: "create" | "edit"
  taskId?: string
}

export function TaskFormView({ mode, taskId }: TaskFormViewProps) {
  const router = useRouter()
  const { token } = useAuth()
  const [values, setValues] = React.useState<TaskFormValues>(INITIAL_VALUES)
  const [original, setOriginal] = React.useState<Task | null>(null)
  const [isLoading, setIsLoading] = React.useState(mode === "edit")
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = React.useState<FieldErrors>({})
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)

  React.useEffect(() => {
    if (mode !== "edit" || !taskId || !token) return
    let cancelled = false
    setIsLoading(true)
    setLoadError(null)
    getTaskApi({ token, id: taskId })
      .then((task) => {
        if (cancelled) return
        setOriginal(task)
        setValues({
          title: task.title,
          description: task.description ?? "",
          status: task.status,
          priority: task.priority,
          dueDate: toDateInputValue(task.dueDate),
        })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiClientError) setLoadError(err.message)
        else setLoadError("Failed to load task")
      })
      .finally(() => {
        if (cancelled) return
        setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [mode, taskId, token])

  function patch(p: Partial<TaskFormValues>): void {
    setValues((prev) => ({ ...prev, ...p }))
  }

  async function onSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!token) return
    setSubmitError(null)
    setFieldErrors({})

    const trimmedDescription = values.description.trim()
    const payload: CreateTaskInput = {
      title: values.title.trim(),
      description: trimmedDescription === "" ? null : trimmedDescription,
      status: values.status,
      priority: values.priority,
      dueDate: fromDateInputValue(values.dueDate),
    }

    if (mode === "create") {
      const parsed = createTaskSchema.safeParse(payload)
      if (!parsed.success) {
        applyZodErrors(parsed.error.issues, setFieldErrors)
        return
      }
      setIsSubmitting(true)
      try {
        await createTaskApi({ token, input: parsed.data })
        router.replace("/tasks")
      } catch (err) {
        setSubmitError(err instanceof ApiClientError ? err.message : "Could not create task")
      } finally {
        setIsSubmitting(false)
      }
      return
    }

    if (!taskId || !original) return
    const update: UpdateTaskInput = buildUpdatePatch(original, payload)
    if (Object.keys(update).length === 0) {
      router.replace("/tasks")
      return
    }
    const parsedUpdate = updateTaskSchema.safeParse(update)
    if (!parsedUpdate.success) {
      applyZodErrors(parsedUpdate.error.issues, setFieldErrors)
      return
    }
    setIsSubmitting(true)
    try {
      await updateTaskApi({ token, id: taskId, patch: parsedUpdate.data })
      router.replace("/tasks")
    } catch (err) {
      setSubmitError(err instanceof ApiClientError ? err.message : "Could not update task")
    } finally {
      setIsSubmitting(false)
    }
  }

  async function onDelete(): Promise<void> {
    if (!token || !taskId) return
    setIsDeleting(true)
    try {
      await deleteTaskApi({ token, id: taskId })
      router.replace("/tasks")
    } catch (err) {
      setSubmitError(err instanceof ApiClientError ? err.message : "Could not delete task")
      setIsDeleting(false)
    }
  }

  if (mode === "edit" && isLoading) {
    return <p className="text-muted-foreground text-sm">Loading task…</p>
  }
  if (mode === "edit" && loadError) {
    return (
      <p role="alert" className="text-destructive text-sm">
        {loadError}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{mode === "create" ? "New task" : "Edit task"}</CardTitle>
          <CardDescription>
            {mode === "create"
              ? "Add what you need to get done."
              : "Update the details and save your changes."}
          </CardDescription>
        </CardHeader>
        <form onSubmit={onSubmit} noValidate>
          <CardContent>
            <div className="flex flex-col gap-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                value={values.title}
                onChange={(e) => patch({ title: e.target.value })}
                aria-invalid={Boolean(fieldErrors.title)}
                required
                maxLength={200}
                autoFocus
              />
              {fieldErrors.title && (
                <p className="text-destructive text-xs">{fieldErrors.title}</p>
              )}
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                value={values.description}
                onChange={(e) => patch({ description: e.target.value })}
                rows={4}
                maxLength={5000}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              <div className="flex flex-col gap-2">
                <Label htmlFor="status">Status</Label>
                <FormSelect
                  id="status"
                  value={values.status}
                  onChange={(e) => patch({ status: e.target.value as TaskStatus })}
                >
                  {TASK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {STATUS_LABEL[s]}
                    </option>
                  ))}
                </FormSelect>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="priority">Priority</Label>
                <FormSelect
                  id="priority"
                  value={values.priority}
                  onChange={(e) => patch({ priority: e.target.value as TaskPriority })}
                >
                  {TASK_PRIORITIES.map((p) => (
                    <option key={p} value={p}>
                      {PRIORITY_LABEL[p]}
                    </option>
                  ))}
                </FormSelect>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="dueDate">Due date</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={values.dueDate}
                  onChange={(e) => patch({ dueDate: e.target.value })}
                />
              </div>
            </div>

            {submitError && (
              <p
                role="alert"
                className="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm"
              >
                {submitError}
              </p>
            )}
          </CardContent>
          <CardFooter className="justify-between">
            <div className="flex items-center gap-2">
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? "Saving…" : mode === "create" ? "Create task" : "Save changes"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => router.replace("/tasks")}
                disabled={isSubmitting}
              >
                Cancel
              </Button>
            </div>
            {mode === "edit" && (
              <Button
                type="button"
                variant="destructive"
                onClick={onDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting…" : "Delete"}
              </Button>
            )}
          </CardFooter>
        </form>
      </Card>

      {mode === "edit" && taskId && <TaskActivityLog taskId={taskId} />}
    </div>
  )
}

function FormSelect(props: React.ComponentProps<"select">) {
  return (
    <select
      {...props}
      className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 rounded-md border bg-clip-padding px-2.5 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:ring-3"
    />
  )
}

function applyZodErrors(
  issues: { path: (string | number)[]; message: string }[],
  set: (e: FieldErrors) => void,
): void {
  const errs: FieldErrors = {}
  for (const issue of issues) {
    const key = issue.path[0]
    if (key === "title" || key === "description" || key === "dueDate") {
      errs[key] = issue.message
    }
  }
  set(errs)
}

function buildUpdatePatch(before: Task, after: CreateTaskInput): UpdateTaskInput {
  const out: UpdateTaskInput = {}
  if (after.title !== before.title) out.title = after.title
  if ((after.description ?? null) !== before.description) out.description = after.description ?? null
  if (after.status && after.status !== before.status) out.status = after.status
  if (after.priority && after.priority !== before.priority) out.priority = after.priority
  if ((after.dueDate ?? null) !== before.dueDate) out.dueDate = after.dueDate ?? null
  return out
}
