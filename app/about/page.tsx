import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import DashboardShell from "@/components/dashboard-shell";

export default function AboutPage() {
  return (
    <DashboardShell>
      {/* Back to Dashboard */}
      <div className="mb-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>

      {/* Hero */}
      <section className="mb-8 rounded-[2rem] border border-blue-100 bg-white px-8 py-14 shadow-[0_24px_80px_-48px_rgba(15,23,42,0.2)] sm:px-12">
        <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
          About us
        </p>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight text-slate-950 sm:text-5xl">
          About Connwry
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-slate-600">
          In a technologically advanced society, we are now able to communicate with people all
          around the globe. Connwry enables individuals, communities, companies, and organisations
          to explore, attend, and organise digital events based on personal, group, and business
          interests and passions.
        </p>
        <p className="mt-4 max-w-3xl text-base leading-8 text-slate-600">
          Our platform is designed to make digital events easier to access and to encourage greater
          engagement and interactivity. Events can include webinars, workshops, games, hackathons,
          networking, conversations, and community and virtual events. Through these digital
          experiences, people can engage, interact, learn, and connect.
        </p>
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <article className="rounded-3xl border border-blue-100 bg-blue-50/80 p-7 sm:p-8">
          <h2 className="text-xl font-semibold tracking-tight text-blue-950">Our mission</h2>
          <p className="mt-3 text-sm leading-7 text-slate-700">
            We believe that digital events should offer more than attendance. Our mission is to
            revolutionise digital events by making them easy to access and bringing people together
            to communicate, engage, learn, and innovate around shared interests, views, and
            aspirations.
          </p>
        </article>
        <article className="rounded-3xl border border-blue-100 bg-white p-7 shadow-sm sm:p-8">
          <h2 className="text-xl font-semibold tracking-tight text-blue-950">For every community</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            Whether you are a student, career professional, artist, entrepreneur, or part of a
            company or community, Connwry can help you explore new areas, learn, and actively
            participate in or create your own events.
          </p>
        </article>
        <article className="rounded-3xl border border-blue-100 bg-white p-7 shadow-sm sm:col-span-2 sm:p-8">
          <h2 className="text-xl font-semibold tracking-tight text-blue-950">Our vision</h2>
          <p className="mt-3 text-sm leading-7 text-slate-600">
            We aspire to build a digitally inclusive and interconnected environment, unrestricted
            by location, that enables broad access and connection. Ideas, people, and digital events
            converge on Connwry to unite communities.
          </p>
        </article>
      </section>
    </DashboardShell>
  );
}
