import { NextResponse } from "next/server"
import { getAdminUser } from "@/lib/admin-auth"

export async function GET() {
  const adminUser = await getAdminUser()
  if (!adminUser) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  }

  return NextResponse.json({ authorized: true })
}