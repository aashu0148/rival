"use client"

import * as React from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { ZodError } from "zod"
import { loginSchema, signupSchema } from "@/lib/contract"
import { ApiClientError } from "@/lib/api-client"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { BrandMark } from "@/components/brand-mark"
import { useAuth } from "../../contexts/auth-context"

type Mode = "login" | "signup"

interface AuthFormViewProps {
  mode: Mode
}

export function AuthFormView({ mode }: AuthFormViewProps) {
  const router = useRouter()
  const { login, signup } = useAuth()
  const [email, setEmail] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [fieldErrors, setFieldErrors] = React.useState<{ email?: string; password?: string }>({})
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = React.useState(false)

  const heading = mode === "login" ? "Welcome back" : "Create your account"
  const subheading =
    mode === "login"
      ? "Sign in to manage your tasks."
      : "Get a fresh task board in seconds."
  const submitLabel = mode === "login" ? "Sign in" : "Sign up"
  const altPrompt =
    mode === "login" ? "Need an account?" : "Already have an account?"
  const altLinkText = mode === "login" ? "Sign up" : "Sign in"
  const altLinkHref = mode === "login" ? "/signup" : "/login"

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    setFieldErrors({})

    const schema = mode === "login" ? loginSchema : signupSchema
    const parsed = schema.safeParse({ email, password })
    if (!parsed.success) {
      const errs: { email?: string; password?: string } = {}
      for (const issue of parsed.error.issues) {
        const key = issue.path[0]
        if (key === "email" || key === "password") errs[key] = issue.message
      }
      setFieldErrors(errs)
      return
    }

    setIsSubmitting(true)
    try {
      if (mode === "login") {
        await login(parsed.data)
      } else {
        await signup(parsed.data)
      }
      router.replace("/tasks")
    } catch (err) {
      if (err instanceof ApiClientError) setSubmitError(err.message)
      else if (err instanceof ZodError) setSubmitError("Invalid input")
      else setSubmitError("Something went wrong. Please try again.")
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="flex w-full max-w-md flex-col items-center gap-6">
      <Link href="/" className="flex flex-col items-center gap-1.5">
        <BrandMark size="lg" />
        <span className="text-muted-foreground text-xs tracking-wider uppercase">
          A focused task manager
        </span>
      </Link>
      <Card className="w-full">
      <CardHeader>
        <CardTitle>{heading}</CardTitle>
        <CardDescription>{subheading}</CardDescription>
      </CardHeader>
      <form onSubmit={onSubmit} noValidate>
        <CardContent>
          <div className="flex flex-col gap-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={Boolean(fieldErrors.email)}
              required
            />
            {fieldErrors.email && (
              <p className="text-destructive text-xs">{fieldErrors.email}</p>
            )}
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="password">Password</Label>
            <Input
              id="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={Boolean(fieldErrors.password)}
              required
            />
            {fieldErrors.password && (
              <p className="text-destructive text-xs">{fieldErrors.password}</p>
            )}
            {mode === "signup" && (
              <p className="text-muted-foreground text-xs">Minimum 6 characters.</p>
            )}
          </div>
          {submitError && (
            <p
              role="alert"
              className="bg-destructive/10 text-destructive rounded-md px-3 py-2 text-sm"
            >
              {submitError}
            </p>
          )}
        </CardContent>
        <CardFooter className="flex-col items-stretch gap-3">
          <Button type="submit" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Please wait…" : submitLabel}
          </Button>
          <p className="text-muted-foreground text-center text-xs">
            {altPrompt}{" "}
            <Link href={altLinkHref} className="text-foreground underline">
              {altLinkText}
            </Link>
          </p>
        </CardFooter>
      </form>
      </Card>
    </div>
  )
}
