import { NextResponse } from "next/server"
import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"
import { getApprovedHost } from "@/lib/host-access"

const categories = ["Sports", "Learning", "AI Training", "Challenges", "Other"]
const statuses = ["Open", "Upcoming", "Closed"]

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