import { NextResponse } from "next/server"
import { desc, eq } from "drizzle-orm"
import { getHostReviewAdmin } from "@/lib/host-review-auth"
import { db } from "@/lib/db"
import { hostRequests, user } from "@/lib/db/schema"
import { sendHostApprovalEmail, sendUserNotification } from "@/lib/host-email"

export async function GET() {
  if (!(await getHostReviewAdmin())) {
    return NextResponse.json({ error: "Host request review is assigned to kamalsdobal@gmail.com" }, { status: 403 })
  }

  const requests = await db
    .select({
      id: hostRequests.id,
      userId: hostRequests.userId,
      name: user.name,
      email: user.email,
      status: hostRequests.status,
      requestedAt: hostRequests.requestedAt,
      reviewedAt: hostRequests.reviewedAt,
      notificationSentAt: hostRequests.notificationSentAt,
    })
    .from(hostRequests)
    .innerJoin(user, eq(user.id, hostRequests.userId))
    .orderBy(desc(hostRequests.requestedAt))
    .limit(100)

  return NextResponse.json({ requests })
}

export async function PATCH(request: Request) {
  const admin = await getHostReviewAdmin()
  if (!admin) {
    return NextResponse.json({ error: "Host request review is assigned to kamalsdobal@gmail.com" }, { status: 403 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 })
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "Invalid host request" }, { status: 400 })
  }

  const fields = body as Record<string, unknown>
  const userId = typeof fields.userId === "string" ? fields.userId : ""
  const status = fields.status
  if (!userId || (status !== "approved" && status !== "rejected")) {
    return NextResponse.json({ error: "Choose approve or reject" }, { status: 400 })
  }

  const [target] = await db
    .select({ id: hostRequests.id, name: user.name, email: user.email, status: hostRequests.status })
    .from(hostRequests)
    .innerJoin(user, eq(user.id, hostRequests.userId))
    .where(eq(hostRequests.userId, userId))
    .limit(1)
  if (!target) return NextResponse.json({ error: "Host request not found" }, { status: 404 })

  const [updated] = await db
    .update(hostRequests)
    .set({ status, reviewedAt: new Date(), reviewedBy: admin.id })
    .where(eq(hostRequests.id, target.id))
    .returning({ status: hostRequests.status, notificationSentAt: hostRequests.notificationSentAt })

  if (target.status === status) return NextResponse.json({ request: updated, emailSent: false })

  if (status === "rejected") {
    try {
      await sendUserNotification(
        target.name,
        target.email,
        "Update on your Conn-Wry host request",
        "Your host access request was not approved at this time. You can submit another request from your dashboard.",
      )
      return NextResponse.json({ request: updated, emailSent: true })
    } catch (error) {
      console.error("Host request was rejected but the decision email was not sent", error)
      return NextResponse.json({ request: updated, emailSent: false })
    }
  }

  try {
    await sendHostApprovalEmail(target.name, target.email)
    const [notified] = await db
      .update(hostRequests)
      .set({ notificationSentAt: new Date() })
      .where(eq(hostRequests.id, target.id))
      .returning({ status: hostRequests.status, notificationSentAt: hostRequests.notificationSentAt })
    return NextResponse.json({ request: notified, emailSent: true })
  } catch (error) {
    console.error("Host was approved but approval email was not sent", error)
    return NextResponse.json({ request: updated, emailSent: false })
  }
}