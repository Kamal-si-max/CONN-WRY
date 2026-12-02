import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import SiteHeader from "@/components/site-header"
import SiteFooter from "@/components/site-footer"
import { db } from "@/lib/db"
import { posts, polls, pollOptions, user } from "@/lib/db/schema"
import { eq } from "drizzle-orm"

type PostPageProps = {
  params: Promise<{ id: string }>
}

async function getPost(id: number) {
  const [post] = await db
    .select({
      id: posts.id,
      content: posts.content,
      createdAt: posts.createdAt,
      userName: user.name,
    })
    .from(posts)
    .leftJoin(user, eq(user.id, posts.userId))
    .where(eq(posts.id, id))
    .limit(1)

  if (!post) return null

  const pollRows = await db
    .select({
      question: polls.question,
      optionText: pollOptions.optionText,
    })
    .from(polls)
    .leftJoin(pollOptions, eq(pollOptions.pollId, polls.id))
    .where(eq(polls.postId, id))

  return {
    ...post,
    poll: pollRows.length
      ? {
          question: pollRows[0].question,
          options: pollRows
            .map(({ optionText }) => optionText)
            .filter((option): option is string => Boolean(option)),
        }
      : null,
  }
}

export async function generateMetadata({ params }: PostPageProps): Promise<Metadata> {
  const { id: rawId } = await params
  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id < 1) return { title: "Post | CONN-WRY" }

  const post = await getPost(id)
  if (!post) return { title: "Post not found | CONN-WRY" }

  const description = post.content.trim().slice(0, 180) || "A post on CONN-WRY"
  return {
    title: `${post.userName ?? "Community member"} on CONN-WRY`,
    description,
    alternates: { canonical: `/posts/${id}` },
    openGraph: {
      type: "article",
      title: `${post.userName ?? "Community member"} on CONN-WRY`,
      description,
      url: `/posts/${id}`,
      siteName: "CONN-WRY",
    },
  }
}

export default async function PublicPostPage({ params }: PostPageProps) {
  const { id: rawId } = await params
  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id < 1) notFound()

  const post = await getPost(id)
  if (!post) notFound()

  return (
    <div className="flex min-h-svh flex-col bg-secondary/40">
      <SiteHeader />
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-10 sm:py-14">
        <article className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-8">
          <div className="flex items-center gap-3">
            <div className="flex size-11 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
              {post.userName?.[0] ?? "U"}
            </div>
            <div className="min-w-0">
              <p className="truncate font-semibold text-slate-950">
                {post.userName ?? "Community member"}
              </p>
              <time
                dateTime={post.createdAt.toISOString()}
                className="text-xs text-slate-500"
              >
                {post.createdAt.toLocaleString()}
              </time>
            </div>
          </div>
          {post.content && (
            <p className="mt-5 whitespace-pre-wrap break-words text-sm leading-7 text-slate-700">
              {post.content}
            </p>
          )}
          {post.poll && (
            <section className="mt-5 rounded-2xl border border-slate-200 bg-slate-50 p-4">
              <h2 className="font-semibold text-slate-900">{post.poll.question}</h2>
              <ul className="mt-3 space-y-2">
                {post.poll.options.map((option, index) => (
                  <li
                    key={`${index}-${option}`}
                    className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700"
                  >
                    {option}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>
        <p className="mt-6 text-center text-sm text-slate-600">
          Join the conversation on{" "}
          <Link
            href="/dashboard"
            className="font-semibold text-emerald-800 underline underline-offset-4"
          >
            CONN-WRY
          </Link>
          .
        </p>
      </main>
      <SiteFooter />
    </div>
  )
}
