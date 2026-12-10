import { NextResponse } from "next/server"
import { and, eq, isNull, or } from "drizzle-orm"
import { ensureProfile } from "@/app/actions/earnings"
import { getActiveUser } from "@/lib/active-session"
import { db } from "@/lib/db"
import { profiles } from "@/lib/db/schema"

export async function POST(request: Request) {
  const activeUser = await getActiveUser()
  if (!activeUser) {
    return NextResponse.json({ error: "Sign in to apply a referral" }, { status: 401 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 })
  }
  const referralCode = body && typeof body === "object" && "referralCode" in body
    ? String((body as { referralCode: unknown }).referralCode).trim().slice(0, 64)
    : ""
  if (!referralCode) return NextResponse.json({ error: "Referral code is required" }, { status: 400 })

  const [referrer] = await db
    .select({ userId: profiles.userId })
    .from(profiles)
    .where(eq(profiles.referralCode, referralCode))
    .limit(1)
  if (!referrer || referrer.userId === activeUser.id) {
    return NextResponse.json({ error: "Invalid referral code" }, { status: 400 })
  }

  const currentProfile = await ensureProfile()
  if (currentProfile.referredBy) {
    return NextResponse.json({ applied: false, alreadyReferred: true })
  }

  const [claimed] = await db
    .update(profiles)
    .set({ referredBy: referralCode })
    .where(and(
      eq(profiles.userId, activeUser.id),
      or(isNull(profiles.referredBy), eq(profiles.referredBy, "")),
    ))
    .returning({ userId: profiles.userId })

  return NextResponse.json({ applied: Boolean(claimed), alreadyReferred: !claimed })
}