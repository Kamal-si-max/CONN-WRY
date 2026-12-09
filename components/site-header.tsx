import Image from "next/image"
import Link from "next/link"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { isAdminEmail } from "@/lib/admin"
import { getApprovedHost } from "@/lib/host-access"
import { SiteNavigation } from "@/components/site-navigation"

export default async function SiteHeader() {
  const session = await auth.api.getSession({ headers: await headers() })
  const isAuthenticated = Boolean(session?.user)
  const isAdmin = Boolean(session?.user && isAdminEmail(session.user.email))
  const isHost = Boolean(session?.user && await getApprovedHost())
  const userName = session?.user.name?.trim() || session?.user.email?.split("@")[0] || "User"

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-background/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
        <Link href={isAuthenticated ? "/dashboard" : "/"} className="flex min-w-0 items-center gap-2.5">
          <Image src="/logo.png" alt="CONN-WRY" width={36} height={36} priority />
          <span className="truncate text-lg font-bold tracking-tight text-slate-950 sm:text-xl">
            CONN-WRY
          </span>
        </Link>
        <SiteNavigation
          isAuthenticated={isAuthenticated}
          isAdmin={isAdmin}
          isHost={isHost}
          userName={userName}
        />
      </div>
    </header>
  )
}
