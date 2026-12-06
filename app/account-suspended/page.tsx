import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db"
import { hostRequests } from "@/lib/db/schema"
import { SuspendedAccountActions } from "@/components/suspended-account-actions"

export default async function SuspendedAccountPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/sign-in")

  const [pendingHostRequest] = await db
    .select({ status: hostRequests.status })
    .from(hostRequests)
    .where(eq(hostRequests.userId, session.user.id))
    .limit(1)

  return (
    <main className="flex min-h-svh items-center justify-center bg-secondary/40 px-4 py-12">
      <section className="w-full max-w-lg rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Account status</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-950">
          {pendingHostRequest?.status === "pending"
            ? "Host request awaiting approval"
            : pendingHostRequest?.status === "rejected"
              ? "Host request rejected"
              : "Account suspended"}
        </h1>
        <p className="mt-3 text-sm leading-6 text-slate-600">
          {pendingHostRequest?.status === "pending"
            ? "Host accounts cannot sign in until an admin approves the request. We will email you after a decision."
            : pendingHostRequest?.status === "rejected"
              ? "This host request was rejected. The account cannot sign in unless an admin approves it. Please contact the administrator for help."
              : "This account is temporarily unable to use Conn-Wry. Please contact support if you believe this is a mistake."}
        </p>
        <SuspendedAccountActions />
      </section>
    </main>
  )
}
