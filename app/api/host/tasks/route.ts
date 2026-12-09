import { NextResponse } from "next/server"
import { and, desc, eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { tasks } from "@/lib/db/schema"
import { getApprovedHost } from "@/lib/host-access"

export async function GET() {
  const host = await getApprovedHost()
  if (!host) return NextResponse.json({ error: "Approved host access required" }, { status: 403 })

  const ownedTasks = await db
    .select({
      id: tasks.id,
      title: tasks.title,
      category: tasks.category,
      active: tasks.active,
      createdAt: tasks.createdAt,
    })
    .from(tasks)
    .where(eq(tasks.hostId, host.id))
    .orderBy(desc(tasks.createdAt))

  return NextResponse.json({ tasks: ownedTasks })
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
    return NextResponse.json({ error: "Check task details and reward values" }, { status: 400 })
  }

  const fields = body as Record<string, unknown>
  const title = typeof fields.title === "string" ? fields.title.trim() : ""
  const description = typeof fields.description === "string" ? fields.description.trim() : ""
  const category = typeof fields.category === "string" ? fields.category.trim() : ""
  const reward = Number(fields.reward)
  const estMinutes = Number(fields.estMinutes)
  const actionUrl = typeof fields.actionUrl === "string" && fields.actionUrl.trim()
    ? fields.actionUrl.trim()
    : null

  if (
    !title || title.length > 120 ||
    !description || description.length > 2000 ||
    !category || category.length > 80 ||
    !Number.isFinite(reward) || reward < 0 || reward > 100000 ||
    !Number.isInteger(estMinutes) || estMinutes < 1 || estMinutes > 1440
  ) {
    return NextResponse.json({ error: "Check task fields and reward values" }, { status: 400 })
  }
  if (actionUrl) {
    try {
      const url = new URL(actionUrl)
      if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Invalid protocol")
    } catch {
      return NextResponse.json({ error: "Enter a valid task URL" }, { status: 400 })
    }
  }

  const [created] = await db.insert(tasks).values({
    hostId: host.id,
    title,
    description,
    category,
    reward: reward.toFixed(2),
    estMinutes,
    actionUrl,
    active: false,
  }).returning()
  return NextResponse.json({ task: created }, { status: 201 })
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
    return NextResponse.json({ error: "Invalid task update" }, { status: 400 })
  }

  const fields = body as Record<string, unknown>
  const id = Number(fields.id)
  if (!Number.isSafeInteger(id) || id < 1 || fields.active !== false) {
    return NextResponse.json({ error: "Hosts can pause tasks; admin review is required to activate them" }, { status: 400 })
  }

  const [updated] = await db
    .update(tasks)
    .set({ active: false })
    .where(and(eq(tasks.id, id), eq(tasks.hostId, host.id)))
    .returning({ id: tasks.id, active: tasks.active })

  if (!updated) return NextResponse.json({ error: "Task not found" }, { status: 404 })
  return NextResponse.json({ task: updated })
}