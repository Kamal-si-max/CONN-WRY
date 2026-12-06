import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { eq } from "drizzle-orm"
import { auth } from "@/lib/auth"
import { getActiveUser } from "@/lib/active-session"
import { db } from "@/lib/db"
import { hostRequests } from "@/lib/db/schema"
import { HostPortal } from "@/components/host-portal"
import DashboardShell from "@/components/dashboard-shell"

export default async function HostPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/sign-in")
  if (!(await getActiveUser())) redirect("/account-suspended")

  const [request] = await db
    .select({ status: hostRequests.status })
    .from(hostRequests)
    .where(eq(hostRequests.userId, session.user.id))
    .limit(1)

  const status = request?.status === "approved" || request?.status === "pending" || request?.status === "rejected"
    ? request.status
    : "none"

  return (
    <DashboardShell>
      <HostPortal initialStatus={status} />
    </DashboardShell>
  )
}