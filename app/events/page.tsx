import { redirect } from "next/navigation"
import DashboardShell from "@/components/dashboard-shell"
import EventsContent from "@/components/events-content"
import { getApprovedHost } from "@/lib/host-access"

export default async function EventsPage() {
  if (await getApprovedHost()) redirect("/host")

  return (
    <DashboardShell>
      <EventsContent />
    </DashboardShell>
  )
}
