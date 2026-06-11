"use client"

import * as React from "react"
import {
  TASK_STATUS,
  createTaskSchema,
  type CreateTaskInput,
  type Task,
} from "@/lib/contract"
import { ApiClientError } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAuth } from "@/features/auth/contexts/auth-context"
import { createTaskApi } from "../../services/tasks-api"
import { fromDateInputValue } from "../../utils/format"
import {
  TaskFormFields,
  type TaskFormFieldErrors,
  type TaskFormValues,
} from "./task-form-fields"

const EMPTY_VALUES: TaskFormValues = {
  title: "",
  description: "",
  status: TASK_STATUS.TODO,
  priority: "medium",
  dueDate: "",
}

interface CreateTaskDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onCreated?: (task: Task) => void
}

export function CreateTaskDialog({ open, onOpenChange, onCreated }: CreateTaskDialogProps) {
  const { token } = useAuth()
  const [values, setValues] = React.useState<TaskFormValues>(EMPTY_VALUES)
  const [errors, setErrors] = React.useState<TaskFormFieldErrors>({})
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  React.useEffect(() => {
    if (!open) {
      setValues(EMPTY_VALUES)
      setErrors({})
      setSubmitError(null)
      setIsSubmitting(false)
    }
  }, [open])

  async function onSubmit(event: React.FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault()
    if (!token) return
    setSubmitError(null)
    setErrors({})

    const trimmedDescription = values.description.trim()
    const payload: CreateTaskInput = {
      title: values.title.trim(),
      description: trimmedDescription === "" ? null : trimmedDescription,
      status: values.status,
      priority: values.priority,
      dueDate: fromDateInputValue(values.dueDate),
    }

    const parsed = createTaskSchema.safeParse(payload)
    if (!parsed.success) {
      const next: TaskFormFieldErrors = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (key === "title" || key === "description" || key === "dueDate") {
          next[key] = issue.message
        }
      }
      setErrors(next)
      return
    }

    setIsSubmitting(true)
    try {
      const created = await createTaskApi({ token, input: parsed.data })
      onCreated?.(created)
      onOpenChange(false)
    } catch (err) {
      setSubmitError(err instanceof ApiClientError ? err.message : "Could not create task")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>New task</DialogTitle>
          <DialogDescription>What do you need to get done?</DialogDescription>
        </DialogHeader>
        <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
          <TaskFormFields
            values={values}
            onChange={(p) => setValues((prev) => ({ ...prev, ...p }))}
            errors={errors}
          />
          {submitError && (
            <p
              role="alert"
              className="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm"
            >
              {submitError}
            </p>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creating…" : "Create task"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
