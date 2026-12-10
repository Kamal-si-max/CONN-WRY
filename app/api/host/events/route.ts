import { NextResponse } from "next/server"
import { and, count, desc, eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { eventRegistrations, events } from "@/lib/db/schema"
import { getApprovedHost } from "@/lib/host-access"

const categories = ["Sports", "Learning", "AI Training", "Challenges", "Other"]
const statuses = ["Open", "Upcoming", "Closed"]

export async function GET() {
  const host = await getApprovedHost()
  if (!host) return NextResponse.json({ error: "Approved host access required" }, { status: 403 })

  const [ownedEvents, registrationCounts] = await Promise.all([
    db
      .select({
        id: events.id,
        title: events.title,
        date: events.date,
        status: events.status,
        createdAt: events.createdAt,
      })
      .from(events)
      .where(eq(events.hostId, host.id))
      .orderBy(desc(events.createdAt)),
    db
      .select({ eventId: eventRegistrations.eventId, total: count() })
      .from(eventRegistrations)
      .innerJoin(events, eq(events.id, eventRegistrations.eventId))
      .where(eq(events.hostId, host.id))
      .groupBy(eventRegistrations.eventId),
  ])
  const counts = new Map(registrationCounts.map((row) => [row.eventId, row.total]))

  return NextResponse.json({
    events: ownedEvents.map((event) => ({
      ...event,
      responseCount: counts.get(event.id) ?? 0,
    })),
  })
}

export async function POST(request: Request) {
  const host = await getApprovedHost()
  if (!host) return NextResponse.json({ error: "Approved host access required" }, { status: 403 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Check the event details" }, { status: 400 })
  }

  const fields = body as Record<string, unknown>
  const title = typeof fields.title === "string" ? fields.title.trim() : ""
  const category = typeof fields.category === "string" ? fields.category : ""
  const description = typeof fields.description === "string" ? fields.description.trim() : ""
  const date = typeof fields.date === "string" ? fields.date : ""
  const status = typeof fields.status === "string" ? fields.status : "Upcoming"
  const parsedDate = new Date(`${date}T00:00:00.000Z`)

  if (
    !title || title.length > 120 ||
    !categories.includes(category) ||
    !description || description.length > 2000 ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(parsedDate.getTime()) ||
    parsedDate.toISOString().slice(0, 10) !== date ||
    !statuses.includes(status)
  ) {
    return NextResponse.json({ error: "Check the event details and try again" }, { status: 400 })
  }

  const [created] = await db.insert(events).values({
    hostId: host.id,
    title,
    category,
    description,
    date,
    status,
  }).returning()
  return NextResponse.json({ event: created }, { status: 201 })
}

export async function PATCH(request: Request) {
  const host = await getApprovedHost()
  if (!host) return NextResponse.json({ error: "Approved host access required" }, { status: 403 })

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid event update" }, { status: 400 })
  }

  const fields = body as Record<string, unknown>
  const id = Number(fields.id)
  const status = fields.status
  if (!Number.isSafeInteger(id) || id < 1 || !statuses.includes(String(status))) {
    return NextResponse.json({ error: "Choose a valid event status" }, { status: 400 })
  }

  const [updated] = await db
    .update(events)
    .set({ status: String(status) })
    .where(and(eq(events.id, id), eq(events.hostId, host.id)))
    .returning({ id: events.id, status: events.status })

  if (!updated) return NextResponse.json({ error: "Event not found" }, { status: 404 })
  return NextResponse.json({ event: updated })
}