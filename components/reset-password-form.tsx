"use client"

import { useState } from "react"
import Link from "next/link"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export function ResetPasswordForm({
  token,
  invalidToken,
}: {
  token: string
  invalidToken: boolean
}) {
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(
    invalidToken || !token ? "This reset link is invalid or has expired. Request a new one." : null,
  )
  const [complete, setComplete] = useState(false)

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(null)
    if (!token) {
      setError("This reset link is invalid or has expired. Request a new one.")
      return
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters.")
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setLoading(true)
    try {
      const result = await authClient.resetPassword({ newPassword: password, token })
      if (result.error) {
        setError(result.error.message ?? "Could not reset password. Request a new link.")
        return
      }
      setComplete(true)
    } catch {
      setError("Could not reset password. Request a new link.")
    } finally {
      setLoading(false)
    }
  }

  if (complete) {
    return (
      <div className="mt-6 space-y-4" role="status">
        <p className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">
          Your password has been reset. You can now sign in with your new password.
        </p>
        <Link href="/sign-in" className="block text-center text-sm font-medium underline underline-offset-4">
          Go to sign in
        </Link>
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 flex flex-col gap-4">
      <div className="flex flex-col gap-2">
        <Label htmlFor="new-password">New password</Label>
        <Input
          id="new-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="confirm-password">Confirm new password</Label>
        <Input
          id="confirm-password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />
      </div>
      {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
      <Button type="submit" disabled={loading || !token || invalidToken}>
        {loading ? "Resetting password..." : "Set new password"}
      </Button>
      <Link href="/forgot-password" className="text-center text-sm font-medium underline underline-offset-4">
        Request a new reset link
      </Link>
    </form>
  )
}
