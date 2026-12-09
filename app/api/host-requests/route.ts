import { NextResponse } from "next/server"
import { eq } from "drizzle-orm"
import { getActiveUser } from "@/lib/active-session"
import { db } from "@/lib/db"
import { hostRequests } from "@/lib/db/schema"
import { sendHostRequestNotification, sendHostRequestReceivedEmail } from "@/lib/host-email"

async function notifyHostReviewer(name: string, email: string) {
  try {
    await sendHostRequestNotification(name, email)
    return true
  } catch (error) {
    console.error("Host request was saved but the admin notification email failed", error)
    return false
  }
}

async function notifyApplicant(name: string, email: string) {
  try {
    await sendHostRequestReceivedEmail(name, email)
    return true
  } catch (error) {
    console.error("Host request was saved but the applicant confirmation email failed", error)
    return false
  }
}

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
    return NextResponse.json({ status: existing.status, adminNotified: null, applicantNotified: null })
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
    const adminNotified = await notifyHostReviewer(activeUser.name, activeUser.email)
    const applicantNotified = await notifyApplicant(activeUser.name, activeUser.email)
    return NextResponse.json({ ...updated, adminNotified, applicantNotified })
  }

  const [created] = await db
    .insert(hostRequests)
    .values({ userId: activeUser.id })
    .onConflictDoNothing({ target: hostRequests.userId })
    .returning({ status: hostRequests.status })

  if (created) {
    const adminNotified = await notifyHostReviewer(activeUser.name, activeUser.email)
    const applicantNotified = await notifyApplicant(activeUser.name, activeUser.email)
    return NextResponse.json({ ...created, adminNotified, applicantNotified }, { status: 201 })
  }

  const [racedRequest] = await db
    .select({ status: hostRequests.status })
    .from(hostRequests)
    .where(eq(hostRequests.userId, activeUser.id))
    .limit(1)
  return NextResponse.json({ ...(racedRequest ?? { status: "pending" }), adminNotified: null, applicantNotified: null })
}