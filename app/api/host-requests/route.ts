import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { getActiveUser } from "@/lib/active-session"
import { db } from "@/lib/db"
import { hostRequests } from "@/lib/db/schema"

export async function POST() {
  const activeUser = await getActiveUser()
  if (!activeUser) {
    return NextResponse.json({ error: "Sign in to request host access" }, { status: 401 })
  }

  const [existing] = await db
    .select()
    .from(hostRequests)
    .where(eq(hostRequests.userId, activeUser.id))
    .limit(1)

  if (existing?.status === "pending" || existing?.status === "approved") {
    return NextResponse.json({ status: existing.status })
  }

  if (existing) {
    const [updated] = await db
      .update(hostRequests)
      .set({
        status: "pending",
        requestedAt: new Date(),
        reviewedAt: null,
        reviewedBy: null,
        notificationSentAt: null,
      })
      .where(eq(hostRequests.id, existing.id))
      .returning({ status: hostRequests.status })
    return NextResponse.json(updated)
  }

  const [created] = await db
    .insert(hostRequests)
    .values({ userId: activeUser.id })
    .onConflictDoNothing({ target: hostRequests.userId })
    .returning({ status: hostRequests.status })

  if (created) return NextResponse.json(created, { status: 201 })

  const [racedRequest] = await db
    .select({ status: hostRequests.status })
    .from(hostRequests)
    .where(eq(hostRequests.userId, activeUser.id))
    .limit(1)
  return NextResponse.json(racedRequest ?? { status: "pending" })
}