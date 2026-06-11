import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import type { Task } from "@/lib/contract"
import { TaskRow } from "@/features/tasks/components/common/task-row"

const baseTask: Task = {
  id: "00000000-0000-0000-0000-000000000001",
  userId: "u1",
  title: "Ship the thing",
  description: null,
  status: "todo",
  priority: "high",
  dueDate: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
}

describe("TaskRow", () => {
  it("renders the title, status, and priority", () => {
    render(<TaskRow task={baseTask} onComplete={() => {}} onDelete={() => {}} />)
    expect(screen.getByText("Ship the thing")).toBeInTheDocument()
    expect(screen.getByText("To do")).toBeInTheDocument()
    expect(screen.getByText("High")).toBeInTheDocument()
  })

  it("calls onComplete when the checkbox is clicked", async () => {
    const onComplete = vi.fn()
    const user = userEvent.setup()
    render(<TaskRow task={baseTask} onComplete={onComplete} onDelete={() => {}} />)
    await user.click(screen.getByRole("checkbox", { name: "Mark as done" }))
    expect(onComplete).toHaveBeenCalledWith(baseTask)
  })

  it("renders a disabled, checked checkbox when the task is done", () => {
    render(
      <TaskRow
        task={{ ...baseTask, status: "done" }}
        onComplete={() => {}}
        onDelete={() => {}}
      />,
    )
    const checkbox = screen.getByRole("checkbox") as HTMLButtonElement
    expect(checkbox).toBeDisabled()
    expect(checkbox.getAttribute("aria-checked")).toBe("true")
  })

  it("calls onDelete with the task when the trash button is clicked", async () => {
    const onDelete = vi.fn()
    const user = userEvent.setup()
    render(<TaskRow task={baseTask} onComplete={() => {}} onDelete={onDelete} />)
    await user.click(screen.getByRole("button", { name: "Delete task" }))
    expect(onDelete).toHaveBeenCalledWith(baseTask)
  })
})
