"use client"

import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { HostEventParticipants } from "@/components/host-event-participants"
import { ShareLinkButton } from "@/components/share-link-button"

type HostStatus = "none" | "pending" | "approved" | "rejected"
type ManagedEvent = { id: number; title: string; date: string; status: "Open" | "Upcoming" | "Closed"; responseCount: number }
type ManagedTask = { id: number; title: string; category: string; active: boolean }
type ManagedParticipant = { registrationId: number; name: string; email: string; joinedAt: string }

const categories = ["Sports", "Learning", "AI Training", "Challenges", "Other"]

export function HostPortal({ initialStatus, referralCode }: { initialStatus: HostStatus; referralCode: string }) {
  const [status, setStatus] = useState(initialStatus)
  const [requestBusy, setRequestBusy] = useState(false)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [requestNotice, setRequestNotice] = useState<string | null>(null)
  const [eventMessage, setEventMessage] = useState<string | null>(null)
  const [taskMessage, setTaskMessage] = useState<string | null>(null)
  const [eventBusy, setEventBusy] = useState(false)
  const [taskBusy, setTaskBusy] = useState(false)
  const [managedEvents, setManagedEvents] = useState<ManagedEvent[]>([])
  const [managedTasks, setManagedTasks] = useState<ManagedTask[]>([])
  const [eventStatusDrafts, setEventStatusDrafts] = useState<Record<number, ManagedEvent["status"]>>({})
  const [managementBusy, setManagementBusy] = useState<string | null>(null)
  const [managementError, setManagementError] = useState<string | null>(null)
  const [managementMessage, setManagementMessage] = useState<string | null>(null)
  const [participantsEventId, setParticipantsEventId] = useState<number | null>(null)
  const [participants, setParticipants] = useState<ManagedParticipant[]>([])
  const [participantsPage, setParticipantsPage] = useState(1)
  const [participantsTotal, setParticipantsTotal] = useState(0)
  const [participantsBusy, setParticipantsBusy] = useState(false)
  const [participantsError, setParticipantsError] = useState<string | null>(null)

  useEffect(() => {
    if (status !== "approved") return
    let active = true

    async function loadContent() {
      try {
        const [eventsResponse, tasksResponse] = await Promise.all([
          fetch("/api/host/events"),
          fetch("/api/host/tasks"),
        ])
        const [eventsResult, tasksResult] = await Promise.all([
          eventsResponse.json(),
          tasksResponse.json(),
        ]) as [{ events?: ManagedEvent[]; error?: string }, { tasks?: ManagedTask[]; error?: string }]
        if (!eventsResponse.ok || !tasksResponse.ok) {
          throw new Error(eventsResult.error ?? tasksResult.error ?? "Could not load your content")
        }
        if (!active) return
        const events = eventsResult.events ?? []
        setManagedEvents(events)
        setManagedTasks(tasksResult.tasks ?? [])
        setEventStatusDrafts(Object.fromEntries(events.map((event) => [event.id, event.status])))
      } catch (caught) {
        if (active) setManagementError(caught instanceof Error ? caught.message : "Could not load your content")
      }
    }

    void loadContent()
    return () => { active = false }
  }, [status])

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
        ? "Task published. Users can now discover it."
        : "Event published.")
    } catch (caught) {
      setMessage(caught instanceof Error ? caught.message : "Could not submit")
    } finally {
      setBusy(false)
    }
  }

  async function saveEventStatus(eventId: number) {
    const status = eventStatusDrafts[eventId]
    if (!status) return
    setManagementBusy(`event-${eventId}`)
    setManagementError(null)
    setManagementMessage(null)
    try {
      const response = await fetch("/api/host/events", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: eventId, status }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not update event")
      setManagedEvents((current) => current.map((event) => event.id === eventId ? { ...event, status } : event))
      setManagementMessage("Event status updated.")
    } catch (caught) {
      setManagementError(caught instanceof Error ? caught.message : "Could not update event")
    } finally {
      setManagementBusy(null)
    }
  }

  async function loadParticipants(eventId: number, page: number) {
    setParticipantsBusy(true)
    setParticipantsError(null)
    try {
      const response = await fetch(`/api/host/events/${eventId}/participants?page=${page}`)
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not load participants")
      setParticipants(result.participants as ManagedParticipant[])
      setParticipantsTotal(result.total as number)
      setParticipantsPage(result.page as number)
    } catch (caught) {
      setParticipantsError(caught instanceof Error ? caught.message : "Could not load participants")
    } finally {
      setParticipantsBusy(false)
    }
  }

  async function toggleParticipants(event: ManagedEvent) {
    if (participantsEventId === event.id) {
      setParticipantsEventId(null)
      setParticipants([])
      return
    }
    setParticipantsEventId(event.id)
    setParticipants([])
    await loadParticipants(event.id, 1)
  }

  async function removeParticipant(eventId: number, registrationId: number) {
    if (!window.confirm("Remove this RSVP from your event?")) return
    setParticipantsBusy(true)
    setParticipantsError(null)
    try {
      const response = await fetch(`/api/host/events/${eventId}/participants`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registrationId }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not remove participant")
      setManagedEvents((current) => current.map((event) => event.id === eventId
        ? { ...event, responseCount: result.responseCount as number }
        : event,
      ))
      const nextPage = participants.length === 1 && participantsPage > 1
        ? participantsPage - 1
        : participantsPage
      await loadParticipants(eventId, nextPage)
      setManagementMessage("Participant removed from the event.")
    } catch (caught) {
      setParticipantsError(caught instanceof Error ? caught.message : "Could not remove participant")
    } finally {
      setParticipantsBusy(false)
    }
  }

  async function pauseTask(taskId: number) {
    setManagementBusy(`task-${taskId}`)
    setManagementError(null)
    setManagementMessage(null)
    try {
      const response = await fetch("/api/host/tasks", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: taskId, active: false }),
      })
      const result = await response.json().catch(() => null)
      if (!response.ok) throw new Error(result?.error ?? "Could not pause task")
      setManagedTasks((current) => current.map((task) => task.id === taskId ? { ...task, active: false } : task))
      setManagementMessage("Task paused. Admin review is required to activate it again.")
    } catch (caught) {
      setManagementError(caught instanceof Error ? caught.message : "Could not pause task")
    } finally {
      setManagementBusy(null)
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
        <>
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
                  <Label htmlFor="host-task-reward">Reward (INR)</Label>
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
              <p className="text-xs leading-5 text-muted-foreground">Published tasks are immediately available to users.</p>
              <Button type="submit" disabled={taskBusy}>{taskBusy ? "Publishing..." : "Publish task"}</Button>
              {taskMessage && <p className="text-sm text-slate-700" role="status">{taskMessage}</p>}
            </form>
          </section>
        </div>
        <section className="space-y-4 border-t border-slate-200 pt-6">
          <div>
            <h2 className="text-lg font-semibold text-slate-950">Manage your content</h2>
            <p className="mt-1 text-sm text-slate-600">Update event availability and pause live tasks. Task activation requires admin review.</p>
          </div>
          {managementError && <p className="rounded-lg bg-red-50 p-3 text-sm text-red-800" role="alert">{managementError}</p>}
          {managementMessage && <p className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800" role="status">{managementMessage}</p>}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="space-y-3">
              <h3 className="font-medium text-slate-900">Your events</h3>
              {managedEvents.length === 0 ? <p className="text-sm text-slate-500">No events created yet.</p> : managedEvents.map((event) => (
                <article key={event.id} className="space-y-3 rounded-lg border border-slate-200 bg-white p-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-medium text-slate-900">{event.title}</p>
                      <p className="text-xs text-slate-500">{event.date} · {event.responseCount} participants</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select aria-label={`Status for ${event.title}`} className="h-9 rounded-md border border-input bg-background px-2 text-sm" value={eventStatusDrafts[event.id] ?? event.status} onChange={(change) => setEventStatusDrafts((current) => ({ ...current, [event.id]: change.target.value as ManagedEvent["status"] }))}>
                        <option>Upcoming</option><option>Open</option><option>Closed</option>
                      </select>
                      <Button type="button" variant="outline" disabled={managementBusy !== null || eventStatusDrafts[event.id] === event.status} onClick={() => void saveEventStatus(event.id)}>
                        {managementBusy === `event-${event.id}` ? "Saving..." : "Save status"}
                      </Button>
                      <ShareLinkButton type="event" id={event.id} referralCode={referralCode} title={event.title} />
                    </div>
                  </div>
                  <HostEventParticipants
                    eventId={event.id}
                    responseCount={event.responseCount}
                    onCountChanged={(responseCount) => setManagedEvents((current) => current.map((item) => item.id === event.id ? { ...item, responseCount } : item))}
                  />
                </article>
              ))}
            </section>
            <section className="space-y-3">
              <h3 className="font-medium text-slate-900">Your tasks</h3>
              {managedTasks.length === 0 ? <p className="text-sm text-slate-500">No tasks submitted yet.</p> : managedTasks.map((task) => (
                <article key={task.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
                  <div>
                    <p className="font-medium text-slate-900">{task.title}</p>
                    <p className="text-xs text-slate-500">{task.category} · {task.active ? "Published" : "Paused"}</p>
                  </div>
                  {task.active && (
                    <div className="flex flex-wrap gap-2">
                      <ShareLinkButton type="task" id={task.id} referralCode={referralCode} title={task.title} />
                      <Button type="button" variant="outline" disabled={managementBusy !== null} onClick={() => void pauseTask(task.id)}>
                        {managementBusy === `task-${task.id}` ? "Pausing..." : "Pause task"}
                      </Button>
                    </div>
                  )}
                </article>
              ))}
            </section>
          </div>
        </section>
        </>
      )}
    </div>
  )
}