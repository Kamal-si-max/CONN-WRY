import Link from "next/link"
import { redirect } from "next/navigation"
import { headers } from "next/headers"
import { auth } from "@/lib/auth"
import { db } from "@/lib/db"
import { count, desc, eq } from "drizzle-orm"
import { eventRegistrations, events, profiles, user } from "@/lib/db/schema"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { buttonVariants } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { CardTitle } from "@/components/ui/card"
import { Edit3, ArrowLeft, Wallet, CalendarDays, ListChecks } from "lucide-react"
import { ensureProfile, getDashboardData } from "@/app/actions/earnings"
import { WithdrawDialog } from "@/components/withdraw-dialog"
import DashboardShell from "@/components/dashboard-shell"
import { getActiveUser } from "@/lib/active-session"
import { getApprovedHost } from "@/lib/host-access"
import { formatINR } from "@/lib/currency"
import { ReferralCard } from "@/components/referral-card"

export default async function ProfilePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/sign-in")
  if (!(await getActiveUser())) redirect("/account-suspended")
  const ensuredProfile = await ensureProfile()

  const [profile] = await db
    .select({
      username: profiles.username,
      background: profiles.background,
      bio: profiles.bio,
      profilePicture: profiles.profilePicture,
      referralCode: profiles.referralCode,
      name: user.name,
      email: user.email,
      image: user.image,
    })
    .from(profiles)
    .leftJoin(user, eq(user.id, profiles.userId))
    .where(eq(user.id, session.user.id))
    .limit(1)

  const isHost = Boolean(await getApprovedHost())
  const data = isHost ? null : await getDashboardData()
  const referralCode = profile?.referralCode ?? ensuredProfile.referralCode ?? data?.profile.referralCode ?? null
  const [referralRow] = referralCode
    ? await db
        .select({ total: count() })
        .from(profiles)
        .where(eq(profiles.referredBy, referralCode))
    : [{ total: 0 }]
  const referralCount = Number(referralRow?.total ?? 0)
  const joinedEvents = isHost
    ? []
    : await db
        .select({
          id: eventRegistrations.id,
          title: events.title,
          category: events.category,
          date: events.date,
          joinedAt: eventRegistrations.createdAt,
        })
        .from(eventRegistrations)
        .innerJoin(events, eq(events.id, eventRegistrations.eventId))
        .where(eq(eventRegistrations.userId, session.user.id))
        .orderBy(desc(eventRegistrations.createdAt))
        .limit(10)

  const backgroundLabel = (() => {
    const raw = String(profile?.background ?? "").toLowerCase()
    if (raw.includes("developer")) return "I am Developer"
    if (raw.includes("student")) return "I am Student"
    if (raw.trim().length === 0) return "No background set"
    return `I am ${profile?.background}`
  })()

  return (
    <DashboardShell>
      {/* ── Back to Dashboard ── */}
      <div className="mb-6">
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to Dashboard
        </Link>
      </div>

      {/* ── Profile card ── */}
      <div className="mb-8 rounded-[2rem] border border-white/10 bg-white/95 p-8 shadow-sm shadow-slate-900/5">
        {/* Header row: avatar + name + edit button */}
        <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar size="lg">
              {profile?.profilePicture ? (
                <AvatarImage
                  src={profile.profilePicture}
                  alt={profile.username ?? profile.name ?? "Profile picture"}
                />
              ) : (
                <AvatarFallback>
                  {(profile?.username ?? profile?.name ?? "U").charAt(0).toUpperCase()}
                </AvatarFallback>
              )}
            </Avatar>
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                Your profile
              </p>
              <h1 className="mt-1 text-2xl font-semibold text-slate-950 sm:text-3xl">
                {profile?.username ?? profile?.name ?? "Unnamed user"}
              </h1>
              <p className="mt-1 text-sm text-slate-500">{backgroundLabel}</p>
            </div>
          </div>

          <Link
            href="/profile/edit"
            className={cn(buttonVariants({ variant: "default", size: "default" }), "gap-2")}
          >
            <Edit3 className="size-4" />
            Edit profile
          </Link>
        </div>

        {/* Info grid */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Full name</p>
            <p className="mt-2 text-base font-medium text-slate-900">{profile?.name ?? "Unknown"}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5">
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Username</p>
            <p className="mt-2 text-base font-medium text-slate-900">{profile?.username ?? "Not set"}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 sm:col-span-2">
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Bio</p>
            <p className="mt-2 text-base font-medium text-slate-900">{profile?.bio ?? "No bio yet"}</p>
          </div>
          <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-5 sm:col-span-2">
            <p className="text-xs font-medium uppercase tracking-widest text-slate-400">Email</p>
            <p className="mt-2 text-base font-medium text-slate-900">{profile?.email}</p>
          </div>
        </div>
      </div>

      {referralCode && (
        <section className="mb-8 rounded-[2rem] border border-white/10 bg-white/95 p-6 shadow-sm shadow-slate-900/5">
          <h2 className="mb-3 text-lg font-semibold text-slate-950">Your referrals</h2>
          <ReferralCard code={referralCode} count={referralCount} />
        </section>
      )}

      {data && <div className="rounded-[2rem] border border-white/10 bg-white/95 p-8 shadow-sm shadow-slate-900/5">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">
              Your money
            </p>
            <CardTitle className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
              Wallet
            </CardTitle>
            <p className="mt-2 text-sm leading-6 text-slate-500">
              {data.balance >= 10
                ? `${formatINR(data.balance)} available. Withdraw via your preferred payout method.`
                : `${formatINR(10 - data.balance)} more to reach the ${formatINR(10)} minimum withdrawal.`}
            </p>
          </div>

          <div className="shrink-0">
            <WithdrawDialog balance={data.balance} />
          </div>
        </div>

        <div className="mt-6 max-w-sm rounded-2xl bg-accent/10 p-5">
          <div className="flex items-center gap-2 text-sm font-medium text-slate-500">
            <Wallet className="size-4" aria-hidden="true" />
            Wallet balance
          </div>
          <p className="mt-2 text-3xl font-semibold text-slate-950">{formatINR(data.balance)}</p>
        </div>
      </div>}

      {!isHost && data && <section className="mt-8 rounded-[2rem] border border-white/10 bg-white/95 p-8 shadow-sm shadow-slate-900/5">
        <div className="mb-6">
          <p className="text-xs uppercase tracking-[0.4em] text-muted-foreground">Your activity</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">Participation</h2>
          <p className="mt-2 text-sm text-slate-500">Events you joined and tasks you completed.</p>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-semibold text-slate-900">
              <CalendarDays className="size-4 text-accent" aria-hidden="true" /> Events joined
            </h3>
            {joinedEvents.length === 0 ? (
              <p className="text-sm text-slate-500">No events joined yet.</p>
            ) : joinedEvents.map((event) => (
              <article key={event.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h4 className="font-medium text-slate-900">{event.title}</h4>
                <p className="mt-1 text-sm text-slate-600">{event.category} · {event.date}</p>
                <p className="mt-1 text-xs text-slate-500">Joined {new Date(event.joinedAt).toLocaleDateString()}</p>
              </article>
            ))}
          </div>
          <div className="space-y-3">
            <h3 className="flex items-center gap-2 font-semibold text-slate-900">
              <ListChecks className="size-4 text-accent" aria-hidden="true" /> Tasks completed
            </h3>
            {data.recentCompletions.length === 0 ? (
              <p className="text-sm text-slate-500">No tasks completed yet.</p>
            ) : data.recentCompletions.map((task) => (
              <article key={task.id} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <h4 className="font-medium text-slate-900">{task.title ?? "Task"}</h4>
                <p className="mt-1 text-sm text-slate-600">{task.category ?? "Activity"} · {formatINR(task.reward)}</p>
                <p className="mt-1 text-xs text-slate-500">Completed {new Date(task.createdAt).toLocaleDateString()}</p>
              </article>
            ))}
          </div>
        </div>
      </section>}
    </DashboardShell>
  )
}
