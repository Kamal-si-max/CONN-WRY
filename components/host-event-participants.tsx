"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"

type Participant = {
  registrationId: number
  name: string
  email: string
  joinedAt: string
}

export function HostEventParticipants({
  eventId,
  responseCount,
  onCountChanged,
}: {
  eventId: number
  responseCount: number
  onCountChanged: (count: number) => void
}) {
  const [open, setOpen] = useState(false)
  const [participants, setParticipants] = useState<Participant[]>([])
  const [page, setPage] = useState(1)
  const [total, setTotal] = useState(responseCount)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function loadParticipants(nextPage: number) {
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/host/events/${eventId}/participants?page=${nextPage}`)
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not load participants")
      setParticipants(result.participants as Participant[])
      setPage(result.page as number)
      setTotal(result.total as number)
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not load participants")
    } finally {
      setBusy(false)
    }
  }

  async function toggle() {
    if (open) {
      setOpen(false)
      return
    }
    setOpen(true)
    await loadParticipants(1)
  }

  async function removeParticipant(registrationId: number) {
    if (!window.confirm("Remove this RSVP from your event?")) return
    setBusy(true)
    setError(null)
    try {
      const response = await fetch(`/api/host/events/${eventId}/participants`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationId }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not remove participant")
      const count = result.responseCount as number
      onCountChanged(count)
      await loadParticipants(Math.min(page, Math.max(1, Math.ceil(count / 50))))
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not remove participant")
      setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <Button type="button" variant="outline" disabled={busy} aria-expanded={open} onClick={() => void toggle()}>
        {open ? "Hide participants" : `Manage participants (${total})`}
      </Button>
      {open && (
        <section className="space-y-3 border-t border-slate-200 pt-3" aria-label="Event participants">
          {error && <p className="text-sm text-destructive" role="alert">{error}</p>}
          {busy && <p className="text-sm text-slate-500" role="status">Loading participants...</p>}
          {!busy && participants.length === 0 && !error && <p className="text-sm text-slate-500">No participants yet.</p>}
          <div className="divide-y divide-slate-100">
            {participants.map((participant) => (
              <div key={participant.registrationId} className="flex flex-wrap items-center justify-between gap-3 py-2">
                <div>
                  <p className="text-sm font-medium text-slate-900">{participant.name}</p>
                  <p className="text-xs text-slate-500">{participant.email} · Joined {new Date(participant.joinedAt).toLocaleDateString()}</p>
                </div>
                <Button type="button" variant="outline" disabled={busy} onClick={() => void removeParticipant(participant.registrationId)}>
                  Remove
                </Button>
              </div>
            ))}
          </div>
          {total > 50 && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs text-slate-500">Page {page} of {Math.ceil(total / 50)}</p>
              <div className="flex gap-2">
                <Button type="button" variant="outline" disabled={busy || page <= 1} onClick={() => void loadParticipants(page - 1)}>Previous</Button>
                <Button type="button" variant="outline" disabled={busy || page >= Math.ceil(total / 50)} onClick={() => void loadParticipants(page + 1)}>Next</Button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  )
}