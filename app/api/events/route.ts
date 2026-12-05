import { NextResponse } from "next/server"
import { asc } from "drizzle-orm"
import { db } from "@/lib/db"
import { events } from "@/lib/db/schema"

export async function GET() {
  const rows = await db.select().from(events).orderBy(asc(events.date))
  return NextResponse.json({ events: rows })
}