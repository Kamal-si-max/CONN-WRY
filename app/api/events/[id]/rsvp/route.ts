import { NextResponse } from "next/server"
import { count, eq } from "drizzle-orm"
import { getActiveUser } from "@/lib/active-session"
import { db } from "@/lib/db"
import { eventRegistrations, events } from "@/lib/db/schema"

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const activeUser = await getActiveUser()
  if (!activeUser) {
    return NextResponse.json({ error: "Sign in to join this event" }, { status: 401 })
  }

  const { id } = await context.params
  const eventId = Number(id)
  if (!Number.isSafeInteger(eventId) || eventId < 1) {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 })
  }

  try {
    const [event] = await db
      .select({ status: events.status })
      .from(events)
      .where(eq(events.id, eventId))
      .limit(1)

    if (!event) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 })
    }
    if (event.status === "Closed") {
      return NextResponse.json({ error: "This event is closed" }, { status: 409 })
    }

    const [registration] = await db
      .insert(eventRegistrations)
      .values({ eventId, userId: activeUser.id })
      .onConflictDoNothing({
        target: [eventRegistrations.eventId, eventRegistrations.userId],
      })
      .returning({ id: eventRegistrations.id })

    const [result] = await db
      .select({ total: count() })
      .from(eventRegistrations)
      .where(eq(eventRegistrations.eventId, eventId))

    return NextResponse.json({
      joined: true,
      alreadyJoined: !registration,
      responseCount: result.total,
    })
  } catch (error) {
    console.error("Could not register for event:", error)
    return NextResponse.json({ error: "Could not join this event right now" }, { status: 500 })
  }
}