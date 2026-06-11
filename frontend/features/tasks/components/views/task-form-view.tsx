"use client"

import * as React from "react"
import { useRouter } from "next/navigation"
import {
  TASK_STATUS,
  updateTaskSchema,
  type CreateTaskInput,
  type Task,
  type UpdateTaskInput,
} from "@/lib/contract"
import { ApiClientError } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { deleteTaskApi, getTaskApi, updateTaskApi } from "../../services/tasks-api"
import { fromDateInputValue, toDateInputValue } from "../../utils/format"
import {
  TaskFormFields,
  type TaskFormFieldErrors,
  type TaskFormValues,
} from "../common/task-form-fields"
import { TaskActivityLog } from "../common/task-activity-log"

const INITIAL_VALUES: TaskFormValues = {
  title: "",
  description: "",
  status: TASK_STATUS.TODO,
  priority: "medium",
  dueDate: "",
}

interface TaskFormViewProps {
  taskId: string
}

export function TaskFormView({ taskId }: TaskFormViewProps) {
  const router = useRouter()
  const { token } = useAuth()
  const [values, setValues] = React.useState<TaskFormValues>(INITIAL_VALUES)
  const [original, setOriginal] = React.useState<Task | null>(null)
  const [isLoading, setIsLoading] = React.useState(true)
  const [loadError, setLoadError] = React.useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = React.useState<TaskFormFieldErrors>({})
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)
  const [isDeleting, setIsDeleting] = React.useState(false)

  React.useEffect(() => {
    if (!taskId || !token) return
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
        setLoadError(err instanceof ApiClientError ? err.message : "Failed to load task")
      })
      .finally(() => {
        if (cancelled) return
        setIsLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [taskId, token])

  async function onSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!token || !original) return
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

    const update: UpdateTaskInput = buildUpdatePatch(original, payload)
    if (Object.keys(update).length === 0) {
      router.replace("/tasks")
      return
    }
    const parsed = updateTaskSchema.safeParse(update)
    if (!parsed.success) {
      const next: TaskFormFieldErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (key === "title" || key === "description" || key === "dueDate") {
          next[key] = issue.message
        }
      }
      setFieldErrors(next)
      return
    }

    setIsSubmitting(true)
    try {
      await updateTaskApi({ token, id: taskId, patch: parsed.data })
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

  if (isLoading) {
    return <p className="text-muted-foreground text-sm">Loading task…</p>
  }
  if (loadError) {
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
          <CardTitle>Edit task</CardTitle>
          <CardDescription>Update the details and save your changes.</CardDescription>
        </CardHeader>
        <form onSubmit={onSubmit} noValidate>
          <CardContent>
            <TaskFormFields
              values={values}
              onChange={(p) => setValues((prev) => ({ ...prev, ...p }))}
              errors={fieldErrors}
            />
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
                {isSubmitting ? "Saving…" : "Save changes"}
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
            <Button
              type="button"
              variant="destructive"
              onClick={onDelete}
              disabled={isDeleting}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </Button>
          </CardFooter>
        </form>
      </Card>

      <TaskActivityLog taskId={taskId} />
    </div>
  )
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
