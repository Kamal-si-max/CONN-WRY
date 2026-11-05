import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { auth } from "@/lib/auth"
import { isAdminEmail } from "@/lib/admin-config"
import { AdminDashboard } from "@/components/admin-dashboard"

export default async function AdminDashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() })

  if (!session?.user) redirect("/admin")
  if (!isAdminEmail(session.user.email)) redirect("/dashboard")

  return <AdminDashboard />
}
