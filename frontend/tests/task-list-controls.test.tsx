import { describe, expect, it, vi } from "vitest"
import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import {
  TaskListControls,
  type TaskListControlsValue,
} from "@/features/tasks/components/common/task-list-controls"

const INITIAL: TaskListControlsValue = {
  status: "",
  search: "",
  sortBy: "createdAt",
  sortOrder: "desc",
}

describe("TaskListControls", () => {
  it("fires onChange with the typed search value", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TaskListControls value={INITIAL} onChange={onChange} />)
    await user.type(screen.getByLabelText("Search tasks"), "milk")
    expect(onChange).toHaveBeenCalled()
    const last = onChange.mock.calls.at(-1)?.[0] as TaskListControlsValue
    expect(last.search).toBe("k")
  })

  it("fires onChange with the new status when the filter changes", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TaskListControls value={INITIAL} onChange={onChange} />)
    await user.selectOptions(screen.getByLabelText("Filter by status"), "in_progress")
    expect(onChange).toHaveBeenLastCalledWith({ ...INITIAL, status: "in_progress" })
  })

  it("fires onChange with the new sort field", async () => {
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(<TaskListControls value={INITIAL} onChange={onChange} />)
    await user.selectOptions(screen.getByLabelText("Sort by"), "priority")
    expect(onChange).toHaveBeenLastCalledWith({ ...INITIAL, sortBy: "priority" })
  })
})
