import { headers } from "next/headers"
import { notFound, redirect } from "next/navigation"
import { and, eq } from "drizzle-orm"
import { auth } from "@/lib/auth"
import { getActiveUser } from "@/lib/active-session"
import { db } from "@/lib/db"
import { events, posts, tasks } from "@/lib/db/schema"
import { getShareTarget } from "@/lib/share-links"

type SharedItemPageProps = {
  params: Promise<{ type: string; id: string }>
  searchParams: Promise<{ ref?: string | string[] }>
}

export default async function SharedItemPage({ params, searchParams }: SharedItemPageProps) {
  const { type, id } = await params
  const target = getShareTarget(type, id)
  if (!target) notFound()

  const numericId = Number(id)
  const exists = type === "event"
    ? (await db.select({ id: events.id }).from(events).where(eq(events.id, numericId)).limit(1)).length > 0
    : type === "task"
      ? (await db.select({ id: tasks.id }).from(tasks).where(and(eq(tasks.id, numericId), eq(tasks.active, true))).limit(1)).length > 0
      : (await db.select({ id: posts.id }).from(posts).where(eq(posts.id, numericId)).limit(1)).length > 0
  if (!exists) notFound()

  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) {
    if (!(await getActiveUser())) redirect("/account-suspended")
    redirect(target)
  }

  const query = await searchParams
  const referralCode = Array.isArray(query.ref) ? query.ref[0] : query.ref
  const signupParams = new URLSearchParams({ next: target })
  if (referralCode) signupParams.set("ref", referralCode.slice(0, 100))
  redirect(`/sign-up?${signupParams.toString()}`)
}