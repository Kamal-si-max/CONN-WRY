"use client"

import Link from "next/link"
import { useCallback, useEffect, useState } from "react"
import { CalendarDays, ChevronLeft, ChevronRight, UserRoundPlus, UserRoundX } from "lucide-react"
import { AdminSignOutButton } from "@/components/admin-login-form"
import { Button } from "@/components/ui/button"

type AccountActivity = {
  username: string
  createdAt: string
  status: "Active" | "Closed"
  closedAt: string | null
}

type ActivityResponse = {
  todayNewAccounts: number
  todayClosedAccounts: number
  accounts: AccountActivity[]
  total: number
  page: number
  pageSize: number
  timeZone: string
}

export function AdminDashboard() {
  const [data, setData] = useState<ActivityResponse | null>(null)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadActivity = useCallback(async (requestedPage: number) => {
    setLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/admin/activity?page=${requestedPage}`)
      const result = await response.json()
      if (!response.ok) {
        setError(result.error ?? "Could not load account activity.")
        return
      }

      setData(result as ActivityResponse)
      setPage(requestedPage)
    } catch {
      setError("Could not load account activity. Check your connection and try again.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadActivity(1)
  }, [loadActivity])

  function formatDate(value: string | null) {
    if (!value) return "—"
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return "—"
    return new Intl.DateTimeFormat(undefined, {
      dateStyle: "medium",
      timeStyle: "short",
      timeZone: data?.timeZone ?? "UTC",
    }).format(date)
  }

  return (
    <main className="min-h-svh bg-slate-50 text-slate-950">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">
              Conn-Wry administration
            </p>
            <h1 className="mt-1 text-2xl font-semibold">Account activity</h1>
          </div>
          <nav className="flex flex-wrap items-center gap-2" aria-label="Admin navigation">
            <Link
              href="/admin"
              className="inline-flex h-9 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-100"
            >
              Admin portal
            </Link>
            <Link
              href="/dashboard"
              className="inline-flex h-9 items-center rounded-lg border border-slate-300 px-3 text-sm font-medium hover:bg-slate-100"
            >
              User dashboard
            </Link>
            <AdminSignOutButton />
          </nav>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Today&apos;s new accounts</p>
              <UserRoundPlus className="size-5 text-emerald-700" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums">
              {loading && !data ? "…" : data?.todayNewAccounts ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Calendar day in {data?.timeZone ?? "UTC"}
            </p>
          </section>
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-slate-600">Today&apos;s closed accounts</p>
              <UserRoundX className="size-5 text-rose-700" aria-hidden="true" />
            </div>
            <p className="mt-3 text-3xl font-semibold tabular-nums">
              {loading && !data ? "…" : data?.todayClosedAccounts ?? "—"}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Logouts are not counted as account closures
            </p>
          </section>
        </div>

        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-2 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-semibold">Account activity</h2>
              <p className="text-sm text-slate-500">
                Usernames and account dates only · {data?.total ?? 0} accounts
              </p>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <CalendarDays className="size-4" aria-hidden="true" />
              {data?.timeZone ?? "UTC"}
            </div>
          </div>

          {error ? (
            <div className="p-8 text-center" role="alert">
              <p className="text-sm text-destructive">{error}</p>
              <Button className="mt-4" variant="outline" onClick={() => void loadActivity(page)}>
                Try again
              </Button>
            </div>
          ) : loading && !data ? (
            <p className="p-8 text-center text-sm text-slate-500" role="status">
              Loading account activity…
            </p>
          ) : data?.accounts.length ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                    <tr>
                      <th className="px-5 py-3 font-medium">Username</th>
                      <th className="px-5 py-3 font-medium">Account created</th>
                      <th className="px-5 py-3 font-medium">Status</th>
                      <th className="px-5 py-3 font-medium">Account closed</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {data.accounts.map((account, index) => (
                      <tr key={`${account.username}-${account.createdAt}-${index}`}>
                        <td className="px-5 py-4 font-medium">{account.username || "Unknown user"}</td>
                        <td className="px-5 py-4 text-slate-600">{formatDate(account.createdAt)}</td>
                        <td className="px-5 py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                              account.status === "Active"
                                ? "bg-emerald-50 text-emerald-800"
                                : "bg-slate-100 text-slate-700"
                            }`}
                          >
                            {account.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-slate-600">{formatDate(account.closedAt)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="flex items-center justify-between border-t border-slate-200 px-5 py-3">
                <p className="text-xs text-slate-500">
                  Page {page} of {Math.max(1, Math.ceil(data.total / data.pageSize))}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={loading || page <= 1}
                    onClick={() => void loadActivity(page - 1)}
                  >
                    <ChevronLeft aria-hidden="true" />
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={loading || page * data.pageSize >= data.total}
                    onClick={() => void loadActivity(page + 1)}
                  >
                    Next
                    <ChevronRight aria-hidden="true" />
                  </Button>
                </div>
              </div>
            </>
          ) : (
            <p className="p-8 text-center text-sm text-slate-500">
              No account activity has been recorded yet.
            </p>
          )}
        </section>
      </div>
    </main>
  )
}
