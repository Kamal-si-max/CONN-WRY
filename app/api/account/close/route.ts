import { headers } from "next/headers"
import { NextResponse } from "next/server"
import { auth } from "@/lib/auth"
import { closeAccount } from "@/lib/close-account"

export async function POST(request: Request) {
  const origin = request.headers.get("origin")
  let originUrl: URL
  try {
    originUrl = new URL(origin ?? "")
  } catch {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 })
  }
  if (originUrl.origin !== new URL(request.url).origin) {
    return NextResponse.json({ error: "Invalid request origin" }, { status: 403 })
  }

  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 })
  }

  try {
    const closed = await closeAccount(session.user.id, "user")
    if (!closed) {
      return NextResponse.json({ error: "Account not found" }, { status: 404 })
    }
    return NextResponse.json({ ok: true })
  } catch (error) {
    console.error("Account closure failed:", error)
    return NextResponse.json({ error: "Could not close account" }, { status: 500 })
  }
}
