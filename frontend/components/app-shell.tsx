"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter, usePathname } from "next/navigation"
import { USER_ROLE } from "@/lib/contract"
import { Button } from "@/components/ui/button"
import { ThemeToggle } from "@/components/theme-toggle"
import { BrandMark } from "@/components/brand-mark"
import { useAuth } from "@/features/auth/contexts/auth-context"

const PUBLIC_PATHS = new Set(["/login", "/signup"])

export function AppShell({ children }: { children: React.ReactNode }) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, isLoading, logout } = useAuth()
  const isPublic = PUBLIC_PATHS.has(pathname ?? "")

  React.useEffect(() => {
    if (isLoading) return
    if (!user && !isPublic) router.replace("/login")
    if (user && isPublic) router.replace("/tasks")
  }, [isLoading, user, isPublic, router])

  if (isLoading) {
    return (
      <div className="bg-background flex min-h-svh items-center justify-center">
        <p className="text-muted-foreground text-sm">Loading…</p>
      </div>
    )
  }

  if (isPublic) {
    return (
      <main className="bg-background flex min-h-svh items-center justify-center p-4">
        <div className="absolute top-4 right-4">
          <ThemeToggle />
        </div>
        {children}
      </main>
    )
  }

  if (!user) return null

  return (
    <div className="bg-background flex min-h-svh flex-col">
      <header className="bg-background/80 border-border sticky top-0 z-10 border-b backdrop-blur">
        <div className="mx-auto flex w-full max-w-5xl items-center justify-between px-4 py-3">
          <Link href="/tasks" className="-m-1 p-1">
            <BrandMark size="sm" />
          </Link>
          <nav className="flex items-center gap-1">
            <Link
              href="/tasks"
              className="text-muted-foreground hover:text-foreground rounded-md px-2.5 py-1 text-sm"
            >
              Tasks
            </Link>
            {user.role === USER_ROLE.ADMIN && (
              <Link
                href="/admin"
                className="text-muted-foreground hover:text-foreground rounded-md px-2.5 py-1 text-sm"
              >
                Admin
              </Link>
            )}
            <span className="text-muted-foreground mx-2 hidden text-xs sm:inline">
              {user.email}
            </span>
            <ThemeToggle />
            <Button variant="outline" size="sm" onClick={logout}>
              Sign out
            </Button>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6">{children}</main>
    </div>
  )
}
