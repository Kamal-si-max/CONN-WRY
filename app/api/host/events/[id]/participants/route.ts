import { NextResponse } from "next/server"
import { and, count, desc, eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { eventRegistrations, events, user } from "@/lib/db/schema"
import { getApprovedHost } from "@/lib/host-access"

const PAGE_SIZE = 50

async function getOwnedEvent(eventId: number, hostId: string) {
  const [event] = await db
    .select({ id: events.id })
    .from(events)
    .where(and(eq(events.id, eventId), eq(events.hostId, hostId)))
    .limit(1)
  return event
}

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const host = await getApprovedHost()
  if (!host) {
    return NextResponse.json({ error: "Approved host access required" }, { status: 403 })
  }

  const { id } = await context.params
  const eventId = Number(id)
  if (!Number.isSafeInteger(eventId) || eventId < 1) {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 })
  }
  if (!(await getOwnedEvent(eventId, host.id))) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 })
  }

  const rawPage = new URL(request.url).searchParams.get("page") ?? "1"
  if (!/^[1-9]\d*$/.test(rawPage)) {
    return NextResponse.json({ error: "Invalid page" }, { status: 400 })
  }
  const page = Number(rawPage)
  const offset = (page - 1) * PAGE_SIZE
  if (!Number.isSafeInteger(offset) || offset > 10_000_000) {
    return NextResponse.json({ error: "Invalid page" }, { status: 400 })
  }

  const [participants, [{ total }]] = await Promise.all([
    db
      .select({
        registrationId: eventRegistrations.id,
        name: user.name,
        email: user.email,
        joinedAt: eventRegistrations.createdAt,
      })
      .from(eventRegistrations)
      .innerJoin(user, eq(user.id, eventRegistrations.userId))
      .where(eq(eventRegistrations.eventId, eventId))
      .orderBy(desc(eventRegistrations.createdAt))
      .limit(PAGE_SIZE)
      .offset(offset),
    db
      .select({ total: count() })
      .from(eventRegistrations)
      .where(eq(eventRegistrations.eventId, eventId)),
  ])

  return NextResponse.json({ participants, total, page, pageSize: PAGE_SIZE })
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const host = await getApprovedHost()
  if (!host) {
    return NextResponse.json({ error: "Approved host access required" }, { status: 403 })
  }

  const { id } = await context.params
  const eventId = Number(id)
  if (!Number.isSafeInteger(eventId) || eventId < 1) {
    return NextResponse.json({ error: "Invalid event" }, { status: 400 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
  const registrationId = body && typeof body === "object"
    ? Number((body as Record<string, unknown>).registrationId)
    : NaN
  if (!Number.isSafeInteger(registrationId) || registrationId < 1) {
    return NextResponse.json({ error: "Invalid participant" }, { status: 400 })
  }
  if (!(await getOwnedEvent(eventId, host.id))) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 })
  }

  const [removed] = await db
    .delete(eventRegistrations)
    .where(and(
      eq(eventRegistrations.id, registrationId),
      eq(eventRegistrations.eventId, eventId),
    ))
    .returning({ id: eventRegistrations.id })
  if (!removed) {
    return NextResponse.json({ error: "Participant not found" }, { status: 404 })
  }

  const [result] = await db
    .select({ total: count() })
    .from(eventRegistrations)
    .where(eq(eventRegistrations.eventId, eventId))
  return NextResponse.json({ responseCount: result.total })
}