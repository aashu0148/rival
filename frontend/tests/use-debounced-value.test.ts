import { describe, expect, it, vi } from "vitest"
import { renderHook, act } from "@testing-library/react"
import { useDebouncedValue } from "@/features/tasks/hooks/use-debounced-value"

describe("useDebouncedValue", () => {
  it("returns the initial value immediately", () => {
    const { result } = renderHook(() => useDebouncedValue("hello", 250))
    expect(result.current).toBe("hello")
  })

  it("only updates after the delay has elapsed", () => {
    vi.useFakeTimers()
    try {
      const { result, rerender } = renderHook(
        ({ value }: { value: string }) => useDebouncedValue(value, 250),
        { initialProps: { value: "first" } },
      )
      rerender({ value: "second" })
      expect(result.current).toBe("first")
      act(() => {
        vi.advanceTimersByTime(249)
      })
      expect(result.current).toBe("first")
      act(() => {
        vi.advanceTimersByTime(1)
      })
      expect(result.current).toBe("second")
    } finally {
      vi.useRealTimers()
    }
  })

  it("cancels in-flight updates when the value changes again", () => {
    vi.useFakeTimers()
    try {
      const { result, rerender } = renderHook(
        ({ value }: { value: string }) => useDebouncedValue(value, 200),
        { initialProps: { value: "a" } },
      )
      rerender({ value: "b" })
      act(() => {
        vi.advanceTimersByTime(150)
      })
      rerender({ value: "c" })
      act(() => {
        vi.advanceTimersByTime(150)
      })
      expect(result.current).toBe("a")
      act(() => {
        vi.advanceTimersByTime(60)
      })
      expect(result.current).toBe("c")
    } finally {
      vi.useRealTimers()
    }
  })
})
