import { eq, inArray, or } from "drizzle-orm"
import { db } from "@/lib/db"
import {
  account,
  accountClosures,
  pollOptions,
  pollVotes,
  polls,
  postLikes,
  posts,
  profiles,
  taskCompletions,
  user,
  verification,
  withdrawals,
} from "@/lib/db/schema"

export async function closeAccount(
  userId: string,
  closedBy: "user" | "admin",
) {
  return db.transaction(async (tx) => {
    const [target] = await tx
      .select({
        id: user.id,
        email: user.email,
        createdAt: user.createdAt,
      })
      .from(user)
      .where(eq(user.id, userId))
      .limit(1)

    if (!target) return false

    const [profile] = await tx
      .select({ username: profiles.username })
      .from(profiles)
      .where(eq(profiles.userId, userId))
      .limit(1)

    await tx
      .insert(accountClosures)
      .values({
        userId,
        username: profile?.username || "Unknown user",
        accountCreatedAt: target.createdAt,
        closedBy,
      })
      .onConflictDoNothing({ target: accountClosures.userId })

    const ownedPosts = await tx
      .select({ id: posts.id })
      .from(posts)
      .where(eq(posts.userId, userId))
    const postIds = ownedPosts.map((post) => post.id)
    const ownedPolls = postIds.length
      ? await tx
          .select({ id: polls.id })
          .from(polls)
          .where(inArray(polls.postId, postIds))
      : []
    const pollIds = ownedPolls.map((poll) => poll.id)

    if (pollIds.length) {
      await tx
        .delete(pollVotes)
        .where(or(eq(pollVotes.userId, userId), inArray(pollVotes.pollId, pollIds)))
      await tx.delete(pollOptions).where(inArray(pollOptions.pollId, pollIds))
      await tx.delete(polls).where(inArray(polls.id, pollIds))
    } else {
      await tx.delete(pollVotes).where(eq(pollVotes.userId, userId))
    }

    if (postIds.length) {
      await tx
        .delete(postLikes)
        .where(or(eq(postLikes.userId, userId), inArray(postLikes.postId, postIds)))
      await tx.delete(posts).where(inArray(posts.id, postIds))
    } else {
      await tx.delete(postLikes).where(eq(postLikes.userId, userId))
    }

    await tx.delete(taskCompletions).where(eq(taskCompletions.userId, userId))
    await tx.delete(withdrawals).where(eq(withdrawals.userId, userId))
    await tx.delete(profiles).where(eq(profiles.userId, userId))
    await tx.delete(verification).where(eq(verification.identifier, target.email))
    await tx.delete(account).where(eq(account.userId, userId))
    await tx.delete(user).where(eq(user.id, userId))

    return true
  })
}
