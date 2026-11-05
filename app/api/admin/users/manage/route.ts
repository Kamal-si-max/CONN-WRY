import { NextResponse } from "next/server"
import { eq, sql } from "drizzle-orm"
import { getAdminUser } from "@/lib/admin-auth"
import { db } from "@/lib/db"
import { profiles, user } from "@/lib/db/schema"

export async function GET(request: Request) {
  if (!(await getAdminUser())) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  }

  const params = new URL(request.url).searchParams
  const username = params.get("username")?.trim()
  const email = params.get("email")?.trim().toLowerCase()
  if (Boolean(username) === Boolean(email)) {
    return NextResponse.json(
      { error: "Provide exactly one username or email address" },
      { status: 400 },
    )
  }

  const matches = await db
    .select({
      id: user.id,
      name: user.name,
      email: user.email,
      username: profiles.username,
      phoneNumber: profiles.phoneNumber,
      background: profiles.background,
      bio: profiles.bio,
      profilePicture: profiles.profilePicture,
      suspended: user.suspended,
      suspensionReason: user.suspensionReason,
    })
    .from(user)
    .leftJoin(profiles, eq(profiles.userId, user.id))
    .where(
      username
        ? eq(profiles.username, username)
        : sql`lower(${user.email}) = ${email}`,
    )
    .limit(2)

  if (matches.length > 1) {
    return NextResponse.json(
      { error: "Multiple accounts match this email. Use the username instead." },
      { status: 409 },
    )
  }
  if (!matches[0]) {
    return NextResponse.json({ error: "User not found" }, { status: 404 })
  }

  return NextResponse.json({ user: matches[0] })
}
