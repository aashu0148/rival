"use client"

import * as React from "react"
import { Search } from "lucide-react"
import {
  TASK_STATUSES,
  TASK_SORT_FIELDS,
  SORT_ORDERS,
  type TaskStatus,
  type TaskSortField,
  type SortOrder,
} from "@/lib/contract"
import { Input } from "@/components/ui/input"
import { STATUS_LABEL } from "../../utils/format"

const SORT_LABEL: Record<TaskSortField, string> = {
  dueDate: "Due date",
  priority: "Priority",
  createdAt: "Created",
}

export interface TaskListControlsValue {
  status: TaskStatus | ""
  search: string
  sortBy: TaskSortField
  sortOrder: SortOrder
}

interface TaskListControlsProps {
  value: TaskListControlsValue
  onChange: (next: TaskListControlsValue) => void
}

export function TaskListControls({ value, onChange }: TaskListControlsProps) {
  function patch(p: Partial<TaskListControlsValue>): void {
    onChange({ ...value, ...p })
  }

  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="relative w-full sm:max-w-xs">
        <Search className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
        <Input
          placeholder="Search by title…"
          value={value.search}
          onChange={(e) => patch({ search: e.target.value })}
          className="pl-8"
          aria-label="Search tasks"
        />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <NativeSelect
          aria-label="Filter by status"
          value={value.status}
          onChange={(e) => patch({ status: e.target.value as TaskStatus | "" })}
        >
          <option value="">All statuses</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Sort by"
          value={value.sortBy}
          onChange={(e) => patch({ sortBy: e.target.value as TaskSortField })}
        >
          {TASK_SORT_FIELDS.map((f) => (
            <option key={f} value={f}>
              Sort: {SORT_LABEL[f]}
            </option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Sort order"
          value={value.sortOrder}
          onChange={(e) => patch({ sortOrder: e.target.value as SortOrder })}
        >
          {SORT_ORDERS.map((o) => (
            <option key={o} value={o}>
              {o === "asc" ? "Asc ↑" : "Desc ↓"}
            </option>
          ))}
        </NativeSelect>
      </div>
    </div>
  )
}

function NativeSelect(props: React.ComponentProps<"select">) {
  return (
    <select
      {...props}
      className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/50 h-9 rounded-md border bg-clip-padding px-2.5 text-sm shadow-xs outline-none transition-[color,box-shadow] focus-visible:ring-3"
    />
  )
}
