"use client"

import { useCallback, useEffect, useState } from "react"
import { Button } from "@/components/ui/button"

type HostRequest = {
  id: number
  userId: string
  name: string
  email: string
  status: "pending" | "approved" | "rejected"
  requestedAt: string
  reviewedAt: string | null
  notificationSentAt: string | null
}

export function HostRequestsPanel() {
  const [requests, setRequests] = useState<HostRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [busyUserId, setBusyUserId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  const loadRequests = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/admin/host-requests")
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not load host requests")
      if (!Array.isArray(result?.requests)) throw new Error("Could not load host requests")
      setRequests(result.requests as HostRequest[])
      setError(null)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load host requests")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadRequests()
  }, [loadRequests])

  async function review(userId: string, status: "approved" | "rejected", revoke = false) {
    if (revoke && !window.confirm("Remove this host's approval? They will keep normal account access and may request host access again.")) return

    setBusyUserId(userId)
    setError(null)
    setMessage(null)
    try {
      const response = await fetch("/api/admin/host-requests", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(revoke ? { userId, action: "revoke" } : { userId, status }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not update host request")
      setMessage(
        revoke
          ? "Host approval removed. The user can still sign in and request host access again."
          : status === "rejected"
            ? "Host request rejected."
          : result.emailSent
            ? "Host approved and approval email sent."
            : "Host approved, but the email failed. Check Resend settings and retry below.",
      )
      await loadRequests()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update host request")
    } finally {
      setBusyUserId(null)
    }
  }

  return (
    <section>
      <div className="mb-5 flex items-end justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-950">Host account requests</h2>
          <p className="text-sm text-slate-600">Approve hosts before they can publish events or submit tasks.</p>
        </div>
        <Button type="button" variant="outline" disabled={loading} onClick={() => void loadRequests()}>
          {loading ? "Refreshing..." : "Refresh"}
        </Button>
      </div>
      {error && <p className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800" role="alert">{error}</p>}
      {message && <p className="mb-4 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800" role="status">{message}</p>}
      {loading && <p className="mb-3 text-sm text-slate-600" role="status">Loading host requests...</p>}
      {!loading && requests.length === 0 && !error && (
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-600">No host requests yet.</p>
      )}
      <div className="space-y-3">
        {requests.map((request) => (
          <article key={request.id} className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="font-semibold text-slate-950">{request.name}</h3>
                <p className="text-sm text-slate-600">{request.email}</p>
                <p className="mt-1 text-xs text-slate-500">
                  Requested {new Date(request.requestedAt).toLocaleString()} · {request.status}
                </p>
                {request.status === "approved" && !request.notificationSentAt && (
                  <p className="mt-1 text-xs text-amber-700">Approval email has not been delivered.</p>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {request.status === "pending" && (
                  <>
                    <Button type="button" disabled={busyUserId !== null} onClick={() => void review(request.userId, "approved")}>
                      {busyUserId === request.userId ? "Saving..." : "Approve"}
                    </Button>
                    <Button type="button" variant="outline" disabled={busyUserId !== null} onClick={() => void review(request.userId, "rejected")}>
                      Reject
                    </Button>
                  </>
                )}
                {request.status === "approved" && !request.notificationSentAt && (
                  <Button type="button" variant="outline" disabled={busyUserId !== null} onClick={() => void review(request.userId, "approved")}>
                    {busyUserId === request.userId ? "Sending..." : "Retry approval email"}
                  </Button>
                )}
                {request.status === "approved" && (
                  <Button type="button" variant="outline" disabled={busyUserId !== null} onClick={() => void review(request.userId, "rejected", true)}>
                    {busyUserId === request.userId ? "Removing..." : "Remove approval"}
                  </Button>
                )}
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}