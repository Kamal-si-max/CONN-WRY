import { NextResponse } from "next/server"
import { asc, count, eq } from "drizzle-orm"
import { getActiveUser } from "@/lib/active-session"
import { ensureProfile } from "@/app/actions/earnings"
import { db } from "@/lib/db"
import { eventRegistrations, events } from "@/lib/db/schema"

export async function GET() {
  const activeUser = await getActiveUser()
  const viewerProfile = activeUser ? await ensureProfile() : null
  const [rows, countRows, joinedRows] = await Promise.all([
    db.select().from(events).orderBy(asc(events.date)),
    db
      .select({ eventId: eventRegistrations.eventId, total: count() })
      .from(eventRegistrations)
      .groupBy(eventRegistrations.eventId),
    activeUser
      ? db
          .select({ eventId: eventRegistrations.eventId })
          .from(eventRegistrations)
          .where(eq(eventRegistrations.userId, activeUser.id))
      : Promise.resolve([]),
  ])

  const counts = new Map(countRows.map((row) => [row.eventId, row.total]))
  const joinedEventIds = new Set(joinedRows.map((row) => row.eventId))

  return NextResponse.json({
    referralCode: viewerProfile?.referralCode ?? null,
    events: rows.map((event) => ({
      ...event,
      responseCount: counts.get(event.id) ?? 0,
      joined: joinedEventIds.has(event.id),
    })),
  })
}