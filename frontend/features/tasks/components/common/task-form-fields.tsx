"use client"

import * as React from "react"
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  type TaskPriority,
  type TaskStatus,
} from "@/lib/contract"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { PRIORITY_LABEL, STATUS_LABEL } from "../../utils/format"

export interface TaskFormValues {
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string
}

export type TaskFormFieldErrors = Partial<
  Record<"title" | "description" | "dueDate", string>
>

interface TaskFormFieldsProps {
  values: TaskFormValues
  onChange: (patch: Partial<TaskFormValues>) => void
  errors: TaskFormFieldErrors
  showStatus?: boolean
}

export function TaskFormFields({
  values,
  onChange,
  errors,
  showStatus = true,
}: TaskFormFieldsProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          value={values.title}
          onChange={(e) => onChange({ title: e.target.value })}
          aria-invalid={Boolean(errors.title)}
          placeholder="e.g. Draft the design review"
          required
          maxLength={200}
          autoFocus
        />
        {errors.title && (
          <p className="text-destructive text-xs">{errors.title}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="description">
          Description
          <span className="text-muted-foreground font-normal">(optional)</span>
        </Label>
        <Textarea
          id="description"
          value={values.description}
          onChange={(e) => onChange({ description: e.target.value })}
          rows={3}
          maxLength={5000}
          placeholder="Add any context, links, or acceptance criteria…"
        />
      </div>

      <div className={`grid gap-3 ${showStatus ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {showStatus && (
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="status">Status</Label>
            <FormSelect
              id="status"
              value={values.status}
              onChange={(e) => onChange({ status: e.target.value as TaskStatus })}
            >
              {TASK_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {STATUS_LABEL[s]}
                </option>
              ))}
            </FormSelect>
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="priority">Priority</Label>
          <FormSelect
            id="priority"
            value={values.priority}
            onChange={(e) => onChange({ priority: e.target.value as TaskPriority })}
          >
            {TASK_PRIORITIES.map((p) => (
              <option key={p} value={p}>
                {PRIORITY_LABEL[p]}
              </option>
            ))}
          </FormSelect>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="dueDate">
            Due date <span className="text-muted-foreground font-normal">(optional)</span>
          </Label>
          <Input
            id="dueDate"
            type="date"
            value={values.dueDate}
            onChange={(e) => onChange({ dueDate: e.target.value })}
          />
        </div>
      </div>
    </div>
  )
}

function FormSelect(props: React.ComponentProps<"select">) {
  return (
    <select
      {...props}
      className="border-input bg-background focus-visible:border-brand focus-visible:ring-brand/15 h-9 rounded-md border px-2.5 text-sm shadow-xs outline-none transition-colors focus-visible:ring-[3px]"
    />
  )
}
