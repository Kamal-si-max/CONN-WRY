import { NextResponse } from "next/server"
import { asc, count } from "drizzle-orm"
import { getAdminUser } from "@/lib/admin-auth"
import { db } from "@/lib/db"
import { eventRegistrations, events } from "@/lib/db/schema"

const categories = ["Sports", "Learning", "AI Training", "Challenges", "Other"]
const statuses = ["Open", "Upcoming", "Closed"]

export async function GET() {
  if (!(await getAdminUser())) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  }
  try {
    const [rows, registrationCounts] = await Promise.all([
      db.select().from(events).orderBy(asc(events.date)),
      db
        .select({ eventId: eventRegistrations.eventId, total: count() })
        .from(eventRegistrations)
        .groupBy(eventRegistrations.eventId),
    ])
    const counts = new Map(registrationCounts.map((row) => [row.eventId, row.total]))
    return NextResponse.json({
      events: rows.map((event) => ({
        ...event,
        responseCount: counts.get(event.id) ?? 0,
      })),
    })
  } catch (error) {
    console.error("Failed to load hosted events", error)
    return NextResponse.json({ error: "Could not load events. Check the database migrations and connection." }, { status: 500 })
  }
}

export async function POST(request: Request) {
  if (!(await getAdminUser())) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  }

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

  try {
    const [created] = await db.insert(events).values({ title, category, description, date, status }).returning()
    return NextResponse.json({ event: created }, { status: 201 })
  } catch (error) {
    console.error("Failed to publish hosted event", error)
    return NextResponse.json({ error: "Could not publish event. Check the database migrations and connection." }, { status: 500 })
  }
}