import { NextResponse } from "next/server"
import { eq, inArray } from "drizzle-orm"

import { getActiveUser } from "@/lib/active-session"
import { getApprovedHost } from "@/lib/host-access"
import { isAdminEmail } from "@/lib/admin"
import { db } from "@/lib/db"
import { posts, polls, pollOptions, pollVotes, postLikes } from "@/lib/db/schema"

export async function DELETE(req: Request, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params
  const activeUser = await getActiveUser()

  if (!activeUser) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const canModeratePosts = isAdminEmail(activeUser.email) || Boolean(await getApprovedHost())

  const postId = Number(id)
  if (!Number.isSafeInteger(postId) || postId < 1) {
    return NextResponse.json({ error: "Invalid post id" }, { status: 400 })
  }

  const result = await db.transaction(async (tx) => {
    const [post] = await tx
      .select({ userId: posts.userId })
      .from(posts)
      .where(eq(posts.id, postId))
      .limit(1)

    if (!post) return "not_found" as const
    if (post.userId !== activeUser.id && !canModeratePosts) {
      return "forbidden" as const
    }

    const postPolls = await tx
      .select({ id: polls.id })
      .from(polls)
      .where(eq(polls.postId, postId))
    const pollIds = postPolls.map(({ id }) => id)

    if (pollIds.length > 0) {
      await tx.delete(pollVotes).where(inArray(pollVotes.pollId, pollIds))
      await tx.delete(pollOptions).where(inArray(pollOptions.pollId, pollIds))
      await tx.delete(polls).where(inArray(polls.id, pollIds))
    }

    await tx.delete(postLikes).where(eq(postLikes.postId, postId))
    await tx.delete(posts).where(eq(posts.id, postId))
    return "deleted" as const
  })

  if (result === "not_found") {
    return NextResponse.json({ error: "Post not found" }, { status: 404 })
  }
  if (result === "forbidden") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 })
  }

  return NextResponse.json({ success: true })
}
