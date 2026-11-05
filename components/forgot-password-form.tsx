"use client"

import { useState } from "react"
import Link from "next/link"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setLoading(true)
    setError(null)

    try {
      const result = await authClient.requestPasswordReset({
        email,
        redirectTo: `${window.location.origin}/reset-password`,
      })
      if (result.error) {
        setError(result.error.message ?? "Could not send reset email. Please try again.")
        return
      }
      setSent(true)
    } catch {
      setError("Could not send reset email. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  if (sent) {
    return (
      <div className="mt-6 space-y-4" role="status">
        <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
          If an account exists and email delivery is configured, a password reset link will be sent. Check your inbox and spam folder. If it does not arrive, ask the site administrator to verify the email delivery setup.
        </p>
        <Link href="/sign-in" className="block text-center text-sm font-medium underline underline-offset-4">
          Back to sign in
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="reset-email">Account email</Label>
        <Input
          id="reset-email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
      </div>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <Button type="submit" disabled={loading}>
        {loading ? "Sending reset link..." : "Send reset link"}
      </Button>
      <Link href="/sign-in" className="text-center text-sm font-medium underline underline-offset-4">
        Back to sign in
      </Link>
    </form>
  )
}
