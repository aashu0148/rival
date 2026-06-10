"use client"

import * as React from "react"
import type { AuthResponse, AuthUser, LoginInput, SignupInput } from "@/lib/contract"
import { STORAGE_KEY } from "@/lib/storage-keys"
import { ApiClientError } from "@/lib/api-client"
import { fetchMeApi, loginApi, signupApi } from "../services/auth-api"

interface AuthState {
  token: string | null
  user: AuthUser | null
  isLoading: boolean
}

interface AuthContextValue extends AuthState {
  login: (input: LoginInput) => Promise<void>
  signup: (input: SignupInput) => Promise<void>
  logout: () => void
}

const AuthContext = React.createContext<AuthContextValue | null>(null)

function readPersistedSession(): { token: string; user: AuthUser } | null {
  if (typeof window === "undefined") return null
  try {
    const token = window.localStorage.getItem(STORAGE_KEY.AUTH_TOKEN)
    const userRaw = window.localStorage.getItem(STORAGE_KEY.AUTH_USER)
    if (!token || !userRaw) return null
    const user = JSON.parse(userRaw) as AuthUser
    return { token, user }
  } catch {
    return null
  }
}

function persistSession(args: { token: string; user: AuthUser }): void {
  window.localStorage.setItem(STORAGE_KEY.AUTH_TOKEN, args.token)
  window.localStorage.setItem(STORAGE_KEY.AUTH_USER, JSON.stringify(args.user))
}

function clearPersistedSession(): void {
  window.localStorage.removeItem(STORAGE_KEY.AUTH_TOKEN)
  window.localStorage.removeItem(STORAGE_KEY.AUTH_USER)
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = React.useState<AuthState>({
    token: null,
    user: null,
    isLoading: true,
  })

  React.useEffect(() => {
    const session = readPersistedSession()
    if (!session) {
      setState({ token: null, user: null, isLoading: false })
      return
    }
    let cancelled = false
    fetchMeApi(session.token)
      .then(({ user }) => {
        if (cancelled) return
        persistSession({ token: session.token, user })
        setState({ token: session.token, user, isLoading: false })
      })
      .catch((err: unknown) => {
        if (cancelled) return
        if (err instanceof ApiClientError && err.status === 401) {
          clearPersistedSession()
          setState({ token: null, user: null, isLoading: false })
          return
        }
        setState({ token: session.token, user: session.user, isLoading: false })
      })
    return () => {
      cancelled = true
    }
  }, [])

  const applyAuthResponse = React.useCallback((res: AuthResponse) => {
    persistSession(res)
    setState({ token: res.token, user: res.user, isLoading: false })
  }, [])

  const login = React.useCallback(
    async (input: LoginInput) => {
      const res = await loginApi(input)
      applyAuthResponse(res)
    },
    [applyAuthResponse],
  )

  const signup = React.useCallback(
    async (input: SignupInput) => {
      const res = await signupApi(input)
      applyAuthResponse(res)
    },
    [applyAuthResponse],
  )

  const logout = React.useCallback(() => {
    clearPersistedSession()
    setState({ token: null, user: null, isLoading: false })
  }, [])

  const value = React.useMemo<AuthContextValue>(
    () => ({ ...state, login, signup, logout }),
    [state, login, signup, logout],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext)
  if (!ctx) throw new Error("useAuth must be used within an AuthProvider")
  return ctx
}
