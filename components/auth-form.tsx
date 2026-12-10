"use client"

import type React from "react"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { authClient } from "@/lib/auth-client"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { sanitizeShareTarget } from "@/lib/share-links"

export function AuthForm({
  mode,
  referralCode,
  returnTo,
}: {
  mode: "sign-in" | "sign-up"
  referralCode?: string
  returnTo?: string
}) {
  const router = useRouter()
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [accountType, setAccountType] = useState<"normal" | "host">("normal")
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  const isSignUp = mode === "sign-up"

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)
    setLoading(true)

    try {
      if (isSignUp) {
        const { error } = await authClient.signUp.email({
          email,
          password,
          name,
        })
        if (error) {
          setError(error.message ?? "Could not create account")
          setLoading(false)
          return
        }
        if (referralCode) {
          const referralResponse = await fetch("/api/referrals/claim", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ referralCode }),
          })
          if (!referralResponse.ok) {
            setError("Your account was created, but the referral could not be applied. Please contact support.")
            setLoading(false)
            return
          }
        }
        if (accountType === "host") {
          const response = await fetch("/api/host-requests", { method: "POST" })
          const result = await response.json().catch(() => null)
          if (!response.ok) {
            setError(result?.error ?? "Account created, but the host request could not be sent. Please try again from your dashboard.")
            setLoading(false)
            return
          }
          await authClient.signOut()
          setSuccess(
            result.adminNotified === false
              ? "Your host request was saved, but the admin notification email could not be sent. It remains visible in the admin portal."
              : "Your account and host request are ready. We will email you after an admin reviews your request.",
          )
          setLoading(false)
          return
        }
      } else {
        const { error } = await authClient.signIn.email({ email, password })
        if (error) {
          setError(error.message ?? "Invalid email or password")
          setLoading(false)
          return
        }
      }
      const signInTarget = typeof window === "undefined"
        ? null
        : sanitizeShareTarget(new URLSearchParams(window.location.search).get("next"))
      router.push(returnTo ?? signInTarget ?? "/dashboard")
      router.refresh()
    } catch {
      setError("Something went wrong. Please try again.")
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      {isSignUp && (
        <div className="flex flex-col gap-2">
          <Label htmlFor="name">Full name</Label>
          <Input
            id="name"
            type="text"
            placeholder="Jordan Rivera"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            autoComplete="name"
          />
        </div>
      )}
      {isSignUp && (
        <fieldset className="flex flex-col gap-2">
          <legend className="text-sm font-medium">Account type</legend>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
            <input
              type="radio"
              name="account-type"
              value="normal"
              checked={accountType === "normal"}
              onChange={() => setAccountType("normal")}
              className="mt-1 accent-primary"
            />
            <span>
              <span className="block text-sm font-medium">Normal account</span>
              <span className="block text-xs text-muted-foreground">Join the community and take part in available tasks.</span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3">
            <input
              type="radio"
              name="account-type"
              value="host"
              checked={accountType === "host"}
              onChange={() => setAccountType("host")}
              className="mt-1 accent-primary"
            />
            <span>
              <span className="block text-sm font-medium">Host account</span>
              <span className="block text-xs text-muted-foreground">Request approval to publish events and submit tasks.</span>
            </span>
          </label>
        </fieldset>
      )}
      <div className="flex flex-col gap-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="email"
        />
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          placeholder="At least 8 characters"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          minLength={8}
          autoComplete={isSignUp ? "new-password" : "current-password"}
        />
      </div>

      {error && (
        <p className="text-sm text-destructive" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="text-sm text-emerald-700" role="status">
          {success} <Link href="/sign-in" className="font-medium underline">Sign in</Link>
        </p>
      )}

      <Button type="submit" className="mt-2 w-full" disabled={loading}>
        {loading
          ? "Please wait..."
          : isSignUp
            ? "Create free account"
            : "User Login"}
      </Button>

      {!isSignUp && (
        <Link
          href="/forgot-password"
          className="text-center text-sm font-medium text-foreground underline-offset-4 hover:underline"
        >
          Forgot password?
        </Link>
      )}

      <p className="text-center text-sm text-muted-foreground">
        {isSignUp ? "Already have an account? " : "New to Conn-Wry? "}
        <Link
          href={(() => {
            const params = new URLSearchParams()
            if (returnTo) params.set("next", returnTo)
            if (isSignUp && referralCode) params.set("ref", referralCode)
            const path = isSignUp ? "/sign-in" : "/sign-up"
            return params.size ? `${path}?${params.toString()}` : path
          })()}
          className="font-medium text-foreground underline-offset-4 hover:underline"
        >
          {isSignUp ? "Sign in" : "Create an account"}
        </Link>
      </p>
    </form>
  )
}
