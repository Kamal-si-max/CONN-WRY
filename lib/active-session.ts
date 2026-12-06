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

  const [hostRequest] = await db
    .select({ status: hostRequests.status })
    .from(hostRequests)
    .where(eq(hostRequests.userId, session.user.id))
    .limit(1)

  if (hostRequest && hostRequest.status !== "approved") return null
  return session.user
}
