"use client"

import * as React from "react"
import { API_ROUTES, type TaskStreamEvent } from "@/lib/contract"
import { config } from "@/lib/config"

interface UseTasksStreamArgs {
  token: string | null
  onEvent: (event: TaskStreamEvent) => void
}

export function useTasksStream({ token, onEvent }: UseTasksStreamArgs): void {
  const handlerRef = React.useRef(onEvent)
  React.useEffect(() => {
    handlerRef.current = onEvent
  }, [onEvent])

  React.useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    void connectStream({
      token,
      signal: controller.signal,
      onEvent: (event) => handlerRef.current(event),
    })
    return () => controller.abort()
  }, [token])
}

interface ConnectStreamArgs {
  token: string
  signal: AbortSignal
  onEvent: (event: TaskStreamEvent) => void
}

async function connectStream({ token, signal, onEvent }: ConnectStreamArgs): Promise<void> {
  try {
    const res = await fetch(`${config.apiBaseUrl}${API_ROUTES.TASKS_STREAM}`, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "text/event-stream",
      },
      signal,
    })
    if (!res.ok || !res.body) return
    const reader = res.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ""
    while (!signal.aborted) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const chunks = buffer.split("\n\n")
      buffer = chunks.pop() ?? ""
      for (const chunk of chunks) {
        const dataLine = chunk
          .split("\n")
          .find((line) => line.startsWith("data:"))
        if (!dataLine) continue
        const payload = dataLine.slice(5).trim()
        if (!payload) continue
        try {
          onEvent(JSON.parse(payload) as TaskStreamEvent)
        } catch {
          // skip malformed payload
        }
      }
    }
  } catch (err) {
    if (signal.aborted) return
    if (err instanceof Error && err.name === "AbortError") return
    // network or auth failure — let the page-level reload handle reconnection on retry
  }
}
