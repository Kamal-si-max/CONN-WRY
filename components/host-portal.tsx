"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"

type HostStatus = "none" | "pending" | "approved" | "rejected"

const categories = ["Sports", "Learning", "AI Training", "Challenges", "Other"]

export function HostPortal({ initialStatus }: { initialStatus: HostStatus }) {
  const [status, setStatus] = useState(initialStatus)
  const [requestBusy, setRequestBusy] = useState(false)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [requestNotice, setRequestNotice] = useState<string | null>(null)
  const [eventMessage, setEventMessage] = useState<string | null>(null)
  const [taskMessage, setTaskMessage] = useState<string | null>(null)
  const [eventBusy, setEventBusy] = useState(false)
  const [taskBusy, setTaskBusy] = useState(false)

  async function requestHostAccess() {
    setRequestBusy(true)
    setRequestError(null)
    try {
      const response = await fetch("/api/host-requests", { method: "POST" })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not request host access")
      setStatus(result.status === "approved" ? "approved" : "pending")
      setRequestNotice(result.adminNotified === false
        ? "Request saved, but the admin notification email failed. Your request remains in the admin portal."
        : "Your request was sent to the designated admin for review.")
    } catch (caught) {
      setRequestError(caught instanceof Error ? caught.message : "Could not request host access")
    } finally {
      setRequestBusy(false)
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>, endpoint: string, setMessage: (value: string | null) => void, setBusy: (value: boolean) => void) {
    event.preventDefault()
    setMessage(null)
    setBusy(true)
    const form = event.currentTarget
    const body = Object.fromEntries(new FormData(form).entries())
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not submit")
      form.reset()
      setMessage(endpoint.endsWith("/tasks")
        ? "Task submitted. It will be available after admin review."
        : "Event published.")
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Could not submit")
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">CONN-WRY</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900">Host workspace</h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">Publish community events and submit tasks for review.</p>
      </header>

      {status !== "approved" ? (
        <section className="max-w-2xl rounded-xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-semibold text-slate-950">
            {status === "pending" ? "Host request pending" : status === "rejected" ? "Host request not approved" : "Request host access"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {status === "pending"
              ? "An admin will review your request. We will email you when a decision is made."
              : status === "rejected"
                ? "You can submit a new request for admin review."
                : "Host accounts need admin approval before they can publish events or submit tasks."}
          </p>
          {status !== "pending" && (
            <Button type="button" className="mt-4" disabled={requestBusy} onClick={() => void requestHostAccess()}>
              {requestBusy ? "Sending request..." : "Request host access"}
            </Button>
          )}
          {requestError && <p className="mt-3 text-sm text-destructive" role="alert">{requestError}</p>}
          {requestNotice && <p className="mt-3 text-sm text-slate-700" role="status">{requestNotice}</p>}
        </section>
      ) : (
        <div className="grid gap-8 lg:grid-cols-2">
          <section>
            <h2 className="mb-3 text-lg font-semibold text-slate-950">Publish an event</h2>
            <form className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5" onSubmit={(event) => void submit(event, "/api/host/events", setEventMessage, setEventBusy)}>
              <div className="space-y-1.5">
                <Label htmlFor="host-event-title">Event title</Label>
                <Input id="host-event-title" name="title" required maxLength={120} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="host-event-category">Category</Label>
                  <select id="host-event-category" name="category" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" required>
                    {categories.map((category) => <option key={category}>{category}</option>)}
                  </select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="host-event-date">Event date</Label>
                  <Input id="host-event-date" name="date" type="date" required />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="host-event-status">Status</Label>
                <select id="host-event-status" name="status" defaultValue="Upcoming" className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                  <option>Upcoming</option><option>Open</option><option>Closed</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="host-event-description">Description</Label>
                <Textarea id="host-event-description" name="description" required maxLength={2000} />
              </div>
              <Button type="submit" disabled={eventBusy}>{eventBusy ? "Publishing..." : "Publish event"}</Button>
              {eventMessage && <p className="text-sm text-slate-700" role="status">{eventMessage}</p>}
            </form>
          </section>

          <section>
            <h2 className="mb-3 text-lg font-semibold text-slate-950">Submit a task</h2>
            <form className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5" onSubmit={(event) => void submit(event, "/api/host/tasks", setTaskMessage, setTaskBusy)}>
              <div className="space-y-1.5">
                <Label htmlFor="host-task-title">Task title</Label>
                <Input id="host-task-title" name="title" required maxLength={120} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="host-task-category">Category</Label>
                  <Input id="host-task-category" name="category" required maxLength={80} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="host-task-reward">Reward (USD)</Label>
                  <Input id="host-task-reward" name="reward" type="number" min="0" max="100000" step="0.01" required />
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="host-task-minutes">Estimated minutes</Label>
                  <Input id="host-task-minutes" name="estMinutes" type="number" min="1" max="1440" step="1" defaultValue="5" required />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="host-task-url">Action URL (optional)</Label>
                  <Input id="host-task-url" name="actionUrl" type="url" placeholder="https://" />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="host-task-description">Description</Label>
                <Textarea id="host-task-description" name="description" required maxLength={2000} />
              </div>
              <p className="text-xs leading-5 text-muted-foreground">Tasks are submitted inactive and need admin review before users can earn from them.</p>
              <Button type="submit" disabled={taskBusy}>{taskBusy ? "Submitting..." : "Submit task"}</Button>
              {taskMessage && <p className="text-sm text-slate-700" role="status">{taskMessage}</p>}
            </form>
          </section>
        </div>
      )}
    </div>
  )
}