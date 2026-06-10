"use client"

import * as React from "react"
import type { AdminTask, ListTasksQuery, PaginatedResponse } from "@/lib/contract"
import { ApiClientError } from "@/lib/api-client"
import { listAdminTasksApi } from "../services/tasks-api"

interface UseAdminTasksQueryArgs {
  token: string | null
  query: Partial<ListTasksQuery>
}

interface UseAdminTasksQueryResult {
  result: PaginatedResponse<AdminTask> | null
  isLoading: boolean
  error: string | null
  refresh: () => void
  setResult: React.Dispatch<React.SetStateAction<PaginatedResponse<AdminTask> | null>>
}

export function useAdminTasksQuery({
  token,
  query,
}: UseAdminTasksQueryArgs): UseAdminTasksQueryResult {
  const [result, setResult] = React.useState<PaginatedResponse<AdminTask> | null>(null)
  const [isLoading, setIsLoading] = React.useState(false)
  const [error, setError] = React.useState<string | null>(null)
  const [tick, setTick] = React.useState(0)

  const queryKey = JSON.stringify(query)

  React.useEffect(() => {
    if (!token) return
    const controller = new AbortController()
    setIsLoading(true)
    setError(null)
    listAdminTasksApi({ token, query })
      .then((res) => {
        if (controller.signal.aborted) return
        setResult(res)
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return
        if (err instanceof ApiClientError) setError(err.message)
        else setError("Failed to load tasks")
      })
      .finally(() => {
        if (controller.signal.aborted) return
        setIsLoading(false)
      })
    return () => controller.abort()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, queryKey, tick])

  const refresh = React.useCallback(() => setTick((t) => t + 1), [])

  return { result, isLoading, error, refresh, setResult }
}
