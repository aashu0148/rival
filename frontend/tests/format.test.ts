import { describe, expect, it } from "vitest"
import {
  fromDateInputValue,
  toDateInputValue,
  formatDueDate,
} from "@/features/tasks/utils/format"

describe("date helpers", () => {
  it("toDateInputValue formats an ISO string as yyyy-mm-dd in local time", () => {
    const iso = new Date(2026, 5, 10, 12, 0, 0).toISOString()
    expect(toDateInputValue(iso)).toBe("2026-06-10")
  })

  it("toDateInputValue returns an empty string for null or invalid input", () => {
    expect(toDateInputValue(null)).toBe("")
    expect(toDateInputValue(undefined)).toBe("")
    expect(toDateInputValue("not-a-date")).toBe("")
  })

  it("fromDateInputValue round-trips back to a yyyy-mm-dd date", () => {
    const iso = fromDateInputValue("2026-06-10")
    expect(iso).not.toBeNull()
    expect(toDateInputValue(iso!)).toBe("2026-06-10")
  })

  it("fromDateInputValue returns null for empty input", () => {
    expect(fromDateInputValue("")).toBeNull()
  })

  it("formatDueDate returns an em dash for null", () => {
    expect(formatDueDate(null)).toBe("—")
  })
})
