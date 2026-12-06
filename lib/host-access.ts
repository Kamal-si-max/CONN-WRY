import "server-only"

import { and, eq } from "drizzle-orm"
import { getActiveUser } from "@/lib/active-session"
import { db } from "@/lib/db"
import { hostRequests } from "@/lib/db/schema"

export async function getApprovedHost() {
  const activeUser = await getActiveUser()
  if (!activeUser) return null

  const [approval] = await db
    .select({ id: hostRequests.id })
    .from(hostRequests)
    .where(and(
      eq(hostRequests.userId, activeUser.id),
      eq(hostRequests.status, "approved"),
    ))
    .limit(1)

  return approval ? activeUser : null
}