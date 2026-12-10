import Link from "next/link"
import { ArrowLeft, Mail } from "lucide-react"
import DashboardShell from "@/components/dashboard-shell"

export default function ContactPage() {
  const contactEmail = process.env.CONTACT_EMAIL?.trim() || "support@connwry.com"

  return (
    <DashboardShell>
      <div className="mx-auto max-w-2xl">
        <Link
          href="/dashboard"
          className="mb-6 inline-flex min-h-11 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-600 shadow-sm transition hover:bg-slate-50 hover:text-slate-900"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
        <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-9">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-700">
            We’re here to help
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight text-slate-950">
            Contact CONN-WRY
          </h1>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            For account or platform support, contact our team. Please do not send
            your password or other login credentials by email.
          </p>
          {contactEmail ? (
            <a
              href={`mailto:${encodeURIComponent(contactEmail).replace(/%40/gi, "@")}`}
              className="mt-6 inline-flex min-h-12 max-w-full items-center gap-3 rounded-xl bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Mail className="size-4 shrink-0" aria-hidden="true" />
              <span className="break-all">{contactEmail}</span>
            </a>
          ) : (
            <p className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              Support email is not configured yet. Please check back later.
            </p>
          )}
        </section>
      </div>
    </DashboardShell>
  )
}
