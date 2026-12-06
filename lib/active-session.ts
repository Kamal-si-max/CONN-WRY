import { headers } from "next/headers"
import { and, eq } from "drizzle-orm"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { hostRequests, user } from "@/lib/db/schema"

export async function getActiveUser() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) return null

  const [account] = await db
    .select({ suspended: user.suspended })
    .from(user)
    .where(eq(user.id, session.user.id))
    .limit(1)

  if (!account || account.suspended) return null

  const [pendingHostRequest] = await db
    .select({ id: hostRequests.id })
    .from(hostRequests)
    .where(and(
      eq(hostRequests.userId, session.user.id),
      eq(hostRequests.status, "pending"),
    ))
    .limit(1)

  if (pendingHostRequest) return null
  return session.user
}
