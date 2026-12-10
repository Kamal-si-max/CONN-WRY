"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Calendar, Tag, Clock, ChevronRight, ArrowLeft, Users } from "lucide-react";
import { ShareLinkButton } from "@/components/share-link-button";

// ─── Types ────────────────────────────────────────────────────────────────────

type Category = "All" | "Sports" | "Learning" | "AI Training" | "Challenges" | "Other";

interface Event {
  id: number;
  title: string;
  category: Exclude<Category, "All">;
  description: string;
  date: string;
  status: "Open" | "Upcoming" | "Closed";
  responseCount: number;
  joined: boolean;
}

const CATEGORIES: Category[] = ["All", "Sports", "Learning", "AI Training", "Challenges", "Other"];

const STATUS_STYLES: Record<Event["status"], string> = {
  Open:     "bg-emerald-50 text-emerald-700 border-emerald-200",
  Upcoming: "bg-blue-50    text-blue-700    border-blue-200",
  Closed:   "bg-slate-100  text-slate-500   border-slate-200",
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function EventsPage() {
  const [activeCategory, setActiveCategory] = useState<Category>("All");
  const [hostedEvents, setHostedEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingEventId, setLoadingEventId] = useState<number | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [responseMessage, setResponseMessage] = useState<string | null>(null);
  const [referralCode, setReferralCode] = useState<string | null>(null);
  const [targetEventId, setTargetEventId] = useState<number | null>(null);

  useEffect(() => {
    const rawId = new URLSearchParams(window.location.search).get("event")
    const id = Number(rawId)
    if (rawId && Number.isSafeInteger(id) && id > 0) setTargetEventId(id)
  }, [])

  useEffect(() => {
    let active = true;
    fetch("/api/events")
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load events")
        const result = await response.json() as { events: Event[]; referralCode: string | null }
        if (active) {
          setHostedEvents(result.events)
          setReferralCode(result.referralCode)
        }
      })
      .catch(() => {
        if (active) setLoadError("Could not load events. Please refresh and try again.")
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!targetEventId || !hostedEvents.some((event) => event.id === targetEventId)) return
    document.getElementById(`event-${targetEventId}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
  }, [targetEventId, hostedEvents])

  const filtered =
    activeCategory === "All"
      ? hostedEvents
      : hostedEvents.filter((e) => e.category === activeCategory);

  async function joinEvent(eventId: number) {
    setLoadingEventId(eventId)
    setResponseMessage(null)
    try {
      const response = await fetch(`/api/events/${eventId}/rsvp`, { method: "POST" })
      const result = await response.json() as { error?: string; responseCount?: number }
      if (!response.ok) {
        setResponseMessage(
          response.status === 401
            ? "Please sign in before joining an event."
            : result.error ?? "Could not join this event. Please try again.",
        )
        return
      }

      setHostedEvents((current) => current.map((event) =>
        event.id === eventId
          ? { ...event, joined: true, responseCount: result.responseCount ?? event.responseCount }
          : event,
      ))
      setResponseMessage("You have joined the event.")
    } catch {
      setResponseMessage("Could not join this event. Please try again.")
    } finally {
      setLoadingEventId(null)
    }
  }

  return (
    <div>
      {/* Back to Dashboard */}
      <div className="mb-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>

      {/* Page heading */}
      <div className="mb-8">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          CONN-WRY
        </p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight text-slate-900 sm:text-4xl">
          Events
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Discover live challenges, learning sessions, and earning opportunities.
        </p>
      </div>

      {/* Category filter */}
      <div className="mb-6 flex flex-wrap gap-2">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setActiveCategory(cat)}
            className={[
              "min-h-11 rounded-full border px-4 py-2 text-sm font-medium transition-all duration-150",
              activeCategory === cat
                ? "border-blue-600 bg-blue-600 text-white shadow-sm"
                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-900",
            ].join(" ")}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Event cards */}
      {responseMessage && <p className="mb-4 text-sm text-slate-700" role="status">{responseMessage}</p>}
      {loadError ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-red-700" role="alert">{loadError}</p>
      ) : loading ? (
        <p className="rounded-2xl bg-white p-6 text-sm text-slate-600" role="status">Loading events...</p>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white py-20 text-center">
          <Calendar className="size-10 text-slate-300" />
          <p className="text-base font-medium text-slate-500">No events in this category yet.</p>
          <p className="text-sm text-slate-400">Check back soon or explore another category.</p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((event) => (
            <div
              key={event.id}
              id={`event-${event.id}`}
              className={`flex flex-col gap-4 rounded-2xl border border-white/10 bg-white p-6 shadow-sm transition-shadow hover:shadow-md ${targetEventId === event.id ? "ring-2 ring-blue-400" : ""}`}
            >
              {/* Header row */}
              <div className="flex items-start justify-between gap-3">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${STATUS_STYLES[event.status]}`}
                >
                  {event.status}
                </span>
                <span className="flex items-center gap-1 text-xs text-slate-400">
                  <Tag className="size-3" aria-hidden="true" />
                  {event.category}
                </span>
              </div>

              {/* Title + description */}
              <div>
                <h2 className="text-base font-semibold text-slate-900 leading-snug">
                  {event.title}
                </h2>
                <p className="mt-1.5 text-sm leading-6 text-slate-500">{event.description}</p>
              </div>

              {/* Footer row */}
              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                <span className="flex items-center gap-1.5 text-xs text-slate-400">
                  <Clock className="size-3.5" aria-hidden="true" />
                  {new Date(event.date).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" })}
                </span>
                <span className="flex items-center gap-1 text-xs text-slate-400" aria-label={`${event.responseCount} attendees`}>
                  <Users className="size-3.5" aria-hidden="true" />
                  {event.responseCount}
                </span>
                <ShareLinkButton type="event" id={event.id} referralCode={referralCode} title={event.title} />
                <button
                  type="button"
                  disabled={event.status === "Closed" || event.joined || loadingEventId !== null}
                  onClick={() => void joinEvent(event.id)}
                  className={[
                    "flex items-center gap-1 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors",
                    event.status === "Closed" || event.joined || loadingEventId !== null
                      ? "cursor-not-allowed text-slate-400"
                      : "bg-blue-600 text-white hover:bg-blue-700",
                  ].join(" ")}
                >
                  {event.status === "Closed" ? "Ended" : event.joined ? "Joined" : loadingEventId === event.id ? "Joining..." : "Join event"}
                  {event.status !== "Closed" && !event.joined && <ChevronRight className="size-3.5" aria-hidden="true" />}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
