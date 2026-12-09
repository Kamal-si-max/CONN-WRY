"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import {
  BriefcaseBusiness,
  CalendarDays,
  CircleHelp,
  Home,
  Info,
  LogIn,
  Megaphone,
  Menu,
  ListChecks,
  Settings,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react"
import { LogoutButton } from "@/components/logout-button"

type SiteNavigationProps = {
  isAuthenticated: boolean
  isAdmin: boolean
  isHost: boolean
  userName: string
}

export function SiteNavigation({ isAuthenticated, isAdmin, isHost, userName }: SiteNavigationProps) {
  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const drawerRef = useRef<HTMLElement>(null)

  useEffect(() => {
    if (!open) return

    closeRef.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus()
        return
      }

      if (event.key !== "Tab" || !drawerRef.current) return
      const focusable = drawerRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled])',
      )
      if (focusable.length === 0) return

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [open])

  function closeMenu() {
    setOpen(false)
  }

  const links = [
    {
      href: isHost ? "/host" : isAuthenticated ? "/dashboard" : "/",
      label: isHost ? "Host workspace" : "Home / Dashboard",
      icon: Home,
    },
    ...(isAuthenticated ? [{ href: "/profile", label: "Profile", icon: UserRound }] : []),
    ...(isAuthenticated && !isHost ? [{ href: "/dashboard/overview", label: "Discover tasks", icon: ListChecks }] : []),
    ...(!isHost ? [{ href: "/events", label: "Discover events", icon: CalendarDays }] : []),
    ...(isAuthenticated && !isHost ? [{ href: "/host", label: "Request host access", icon: Megaphone }] : []),
    { href: "/careers", label: "Careers", icon: BriefcaseBusiness },
    { href: "/about", label: "About Us", icon: Info },
    { href: "/contact", label: "Helpdesk / Contact Support", icon: CircleHelp },
    ...(isAuthenticated ? [{ href: "/settings", label: "Settings", icon: Settings }] : []),
    ...(isAdmin
      ? [{ href: "/admin/dashboard", label: "Admin Dashboard", icon: ShieldCheck }]
      : []),
  ]

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        aria-controls="site-navigation-drawer"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
      >
        {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
      </button>

      {open && (
        <div className="fixed inset-0 z-50">
          <button
            type="button"
            aria-label="Close navigation menu"
            tabIndex={-1}
            onClick={closeMenu}
            className="absolute inset-0 h-full w-full cursor-default bg-slate-950/35"
          />
          <aside
            ref={drawerRef}
            id="site-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Main navigation"
            className="navigation-drawer-in absolute right-0 top-0 flex h-full w-[min(22rem,88vw)] flex-col border-l border-blue-200 bg-blue-100 p-5 shadow-2xl shadow-slate-950/15"
          >
            <div className="mb-5 flex items-center justify-between rounded-xl border border-blue-100 bg-white px-3 pb-4 pt-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-bold tracking-tight text-blue-950">
                  {isAuthenticated ? userName : "CONN-WRY"}
                </p>
                <p className="mt-0.5 text-xs text-blue-700/70">Navigate your community</p>
              </div>
              <button
                ref={closeRef}
                type="button"
                aria-label="Close navigation menu"
                onClick={closeMenu}
                className="inline-flex size-10 items-center justify-center rounded-full text-slate-600 transition hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
              >
                <X className="size-5" aria-hidden="true" />
              </button>
            </div>

            <nav
              className="shrink-0 max-h-[calc(100dvh-13rem)] space-y-1 overflow-y-auto"
              aria-label="Main navigation"
            >
              {links.map(({ href, label, icon: Icon }) => (
                <Link
                  key={href}
                  href={href}
                  onClick={closeMenu}
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-blue-100 bg-white px-3 py-3 text-sm font-medium text-blue-950 shadow-sm transition hover:border-blue-200 hover:bg-blue-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <Icon className="size-5 shrink-0 text-blue-600" aria-hidden="true" />
                  <span>{label}</span>
                </Link>
              ))}
            </nav>

            <div className="mt-4 rounded-xl border border-blue-100 bg-white pt-3">
              {isAuthenticated ? (
                <LogoutButton
                  variant="icon-link"
                  className="flex min-h-12 w-full items-center gap-3 rounded-xl px-3 py-3 text-left text-sm font-medium text-red-600 transition hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                />
              ) : (
                <Link
                  href="/sign-in"
                  onClick={closeMenu}
                  className="flex min-h-12 items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-blue-950 transition hover:bg-blue-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
                >
                  <LogIn className="size-5 text-blue-600" aria-hidden="true" />
                  <span>Sign in</span>
                </Link>
              )}
            </div>
          </aside>
        </div>
      )}
    </>
  )
}
