"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { Button } from "@/components/ui/button"
import { MoreHorizontal, Share2, ThumbsDown, ThumbsUp, Trash2 } from "lucide-react"
import { toast } from "sonner"
import { getSharePath } from "@/lib/share-links"

type PollOption = {
  id: number
  optionText: string
  votes: number
}

type Poll = {
  id: number
  question: string
  options: PollOption[]
  selectedOptionId: number | null
}

type Post = {
  id: number
  userId: string
  userName: string
  createdAt: string
  content: string
  poll: Poll | null
  likes: number
  dislikes: number
  userReaction: "like" | "dislike" | null
  canDelete: boolean
}

type PostsResponse = {
  posts: Post[]
  currentUserId: string | null
}

export function Feed({ referralCode }: { referralCode: string }) {
  const [posts, setPosts] = useState<Post[]>([])
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const [postPermissionsLoaded, setPostPermissionsLoaded] = useState(false)
  const [saving, setSaving] = useState<Record<number, boolean>>({})
  const [openMenuPostId, setOpenMenuPostId] = useState<number | null>(null)
  const [deletingPostId, setDeletingPostId] = useState<number | null>(null)
  const postMenuRef = useRef<HTMLDivElement>(null)

  const CACHE_KEY = "feed.posts.v1"

  function saveCache(data: Post[]) {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data))
    } catch {}
  }

  useEffect(() => {
    if (openMenuPostId === null) return

    function handlePointerDown(event: PointerEvent) {
      if (!postMenuRef.current?.contains(event.target as Node)) {
        setOpenMenuPostId(null)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpenMenuPostId(null)
    }

    document.addEventListener("pointerdown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [openMenuPostId])

  useEffect(() => {
    async function loadPosts() {
      setPostPermissionsLoaded(false)
      try {
        const res = await fetch("/api/posts?limit=10", {
          cache: "no-store",
        })

        if (!res.ok) return

        const data: PostsResponse = await res.json()

        setPosts(data.posts)
        setCurrentUserId(data.currentUserId)
        setPostPermissionsLoaded(true)

        saveCache(data.posts)
      } catch (err) {
        console.error(err)
      }
    }

    try {
      const cached = localStorage.getItem(CACHE_KEY)

      if (cached) {
        setPosts(JSON.parse(cached))
      }
    } catch {}

    loadPosts()

    window.addEventListener("post-created", loadPosts)

    return () => {
      window.removeEventListener("post-created", loadPosts)
    }
  }, [])

  async function handleReaction(
  postId: number,
  type: "like" | "dislike"
) {
  const previousPosts = posts

  const optimistic = posts.map((post) => {
    if (post.id !== postId) return post

    let likes = post.likes
    let dislikes = post.dislikes
    let userReaction: "like" | "dislike" | null = type

    if (post.userReaction === type) {
      if (type === "like") likes--
      else dislikes--

      userReaction = null
    } else {
      if (post.userReaction === "like") likes--
      if (post.userReaction === "dislike") dislikes--

      if (type === "like") likes++
      else dislikes++
    }

    return {
      ...post,
      likes: Math.max(0, likes),
      dislikes: Math.max(0, dislikes),
      userReaction,
    }
  })

  setPosts(optimistic)
  saveCache(optimistic)

  setSaving((prev) => ({
    ...prev,
    [postId]: true,
  }))

  try {
    const res = await fetch(`/api/posts/${postId}/reaction`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        reaction: type,
      }),
    })

    if (!res.ok) {
      throw new Error("Failed")
    }

    const updated = await res.json()

    setPosts((current) => {
      const settled = current.map((post) =>
        post.id === postId
          ? {
              ...post,
              likes: updated.likes,
              dislikes: updated.dislikes,
              userReaction: updated.userReaction,
            }
          : post
      )

      saveCache(settled)
      return settled
    })
  } catch (err) {
    console.error(err)

    setPosts(previousPosts)
    saveCache(previousPosts)

    alert("Couldn't save your reaction")
  } finally {
    setSaving((prev) => ({
      ...prev,
      [postId]: false,
    }))
  }
}

  async function sharePost(post: Post) {
    const url = new URL(getSharePath("post", post.id, referralCode), window.location.origin).toString()
    setOpenMenuPostId(null)

    try {
      if (typeof navigator.share === "function") {
        await navigator.share({
          title: "CONN-WRY post",
          text: post.content || "View this post on CONN-WRY",
          url,
        })
        toast.success("Post shared")
        return
      }

      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard access is unavailable")
      }
      await navigator.clipboard.writeText(url)
      toast.success("Post link copied")
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return
      console.error("Could not share post:", error)
      toast.error("Could not share this post. Please try again.")
    }
  }

  async function deletePost(postId: number) {
    if (!window.confirm("Delete this post and its poll and reactions? This cannot be undone.")) {
      return
    }

    setOpenMenuPostId(null)
    setDeletingPostId(postId)
    try {
      const response = await fetch(`/api/posts/${postId}`, { method: "DELETE" })
      if (!response.ok) {
        const result = await response.json().catch(() => null)
        throw new Error(result?.error ?? "Could not delete post")
      }

      setPosts((current) => {
        const next = current.filter((post) => post.id !== postId)
        saveCache(next)
        return next
      })
      toast.success("Post deleted")
    } catch (error) {
      console.error("Could not delete post:", error)
      toast.error(error instanceof Error ? error.message : "Could not delete post")
    } finally {
      setDeletingPostId(null)
    }
  }

  async function handlePollVote(postId: number, pollId: number, optionId: number) {
    if (!currentUserId) {
      alert("Please sign in to vote on polls.")
      return
    }

    const previousPosts = posts
    const optimistic = posts.map((post) => {
      if (post.id !== postId) return post
      if (!post.poll) return post

      const currentSelected = post.poll.selectedOptionId
      const newSelected = currentSelected === optionId ? null : optionId

      return {
        ...post,
        poll: {
          ...post.poll,
          selectedOptionId: newSelected,
          options: post.poll.options.map((option) => {
            let votes = option.votes
            if (option.id === optionId) {
              votes = option.id === currentSelected ? Math.max(0, votes - 1) : votes + 1
            }
            if (currentSelected && option.id === currentSelected && currentSelected !== optionId) {
              votes = Math.max(0, votes - 1)
            }
            return {
              ...option,
              votes,
            }
          }),
        },
      }
    })

    setPosts(optimistic)
    saveCache(optimistic)

    setSaving((prev) => ({ ...prev, [postId]: true }))
    try {
      const res = await fetch(`/api/posts/poll-vote/${pollId}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ optionId }),
      })

      if (!res.ok) {
        setPosts(previousPosts)
        alert("Could not save your poll vote")
        return
      }

      const updated = await res.json()
      setPosts((current) => {
  const settled = current.map((post) => {
    if (post.id !== postId) return post
    if (!post.poll) return post

    const voteMap = new Map<number, number>(
      updated.voteCounts.map((item: { optionId: number; total: number }) => [
        item.optionId,
        item.total,
      ])
    )

    return {
      ...post,
      poll: {
        ...post.poll,
        selectedOptionId: updated.selectedOptionId,
        options: post.poll.options.map((option) => ({
          ...option,
          votes: voteMap.get(option.id) ?? option.votes,
        })),
      },
    }
  })

  saveCache(settled)
  return settled
  alert("Could not save your poll vote")
})
    } catch {
      setPosts(previousPosts)
      saveCache(previousPosts)
      alert("Could not save your poll vote")
    } finally {
      setSaving((prev) => ({ ...prev, [postId]: false }))
    }
  }

  const postCountLabel = useMemo(() => {
    const count = posts.length
    return count === 0 ? "No posts yet" : `${count} ${count === 1 ? "post" : "posts"}`
  }, [posts.length])

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between rounded-3xl border border-slate-200/80 bg-slate-50/70 px-4 py-3 text-sm text-slate-600 shadow-sm shadow-slate-900/5">
        <span className="font-medium text-slate-900">Feed</span>
        <span>{postCountLabel}</span>
      </div>

      {posts.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300/80 bg-white/80 p-8 text-center text-sm text-slate-500">
          No posts available yet. Create the first update and share it with your network.
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <article
              key={post.id}
              className="rounded-[1.5rem] border border-slate-200/80 bg-white/90 p-5 shadow-sm shadow-slate-900/5"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-full bg-emerald-500 text-sm font-semibold text-white shadow-sm shadow-emerald-500/20">
                    {post.userName?.[0] ?? "U"}
                  </div>
                  <div>
                    <p className="font-semibold text-slate-900">{post.userName}</p>
                    <p className="text-xs text-slate-500">
                      {post.createdAt ? new Date(post.createdAt).toLocaleString() : ""}
                    </p>
                  </div>
                </div>
                <div
                  ref={openMenuPostId === post.id ? postMenuRef : null}
                  className="relative shrink-0"
                >
                  <button
                    type="button"
                    aria-label="Post actions"
                    aria-expanded={openMenuPostId === post.id}
                    onClick={() =>
                      setOpenMenuPostId((current) =>
                        current === post.id ? null : post.id,
                      )
                    }
                    disabled={deletingPostId === post.id}
                    className="inline-flex size-11 items-center justify-center rounded-full text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 disabled:opacity-50"
                  >
                    <MoreHorizontal className="size-5" aria-hidden="true" />
                  </button>
                  {openMenuPostId === post.id && (
                    <div
                      aria-label="Post actions"
                      className="absolute right-0 top-full z-20 mt-1 w-48 rounded-xl border border-slate-200 bg-white p-1.5 shadow-lg shadow-slate-900/10"
                    >
                      <button
                        type="button"
                        onClick={() => void sharePost(post)}
                        className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                      >
                        <Share2 className="size-4" aria-hidden="true" />
                        Share post
                      </button>
                      {postPermissionsLoaded && post.canDelete && (
                          <button
                            type="button"
                            onClick={() => void deletePost(post.id)}
                            className="flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
                          >
                            <Trash2 className="size-4" aria-hidden="true" />
                            Delete post
                          </button>
                        )}
                    </div>
                  )}
                </div>
              </div>

              <p className="mt-4 text-sm leading-7 text-slate-700">{post.content}</p>

              {post.poll && (
                <div className="mt-5 rounded-3xl border border-slate-200/80 bg-slate-50/70 p-4">
                  <p className="font-semibold text-slate-900">{post.poll.question}</p>
                  <div className="mt-3 space-y-2">
                    {post.poll.options.map((option) => (
                    <button
                      key={option.id}
                      type="button"
                      disabled={saving[post.id]}
                      onClick={() => handlePollVote(post.id, post.poll!.id, option.id)}
                      className={`flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm transition ${
                        post.poll?.selectedOptionId === option.id
                          ? "border-emerald-500 bg-emerald-50 text-slate-900 shadow-sm"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span>{option.optionText}</span>
                      <span className="text-slate-500">
                        {option.votes} vote{option.votes === 1 ? "" : "s"}
                      </span>
                    </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-center gap-3 text-sm text-slate-500">
                  <span>{post.likes} likes</span>
                  <span>{post.dislikes} dislikes</span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saving[post.id]}
                    className={`min-h-11 gap-2 ${post.userReaction === "like" ? "border-emerald-500 bg-emerald-500 text-white hover:bg-emerald-600" : "border-slate-200 text-slate-700 hover:bg-slate-100"}`}
                    onClick={() => handleReaction(post.id, "like")}
                  >
                    <ThumbsUp className="size-4" />
                    Like
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={saving[post.id]}
                    className={`min-h-11 gap-2 ${post.userReaction === "dislike" ? "border-red-500 bg-red-500 text-white hover:bg-red-600" : "border-slate-200 text-slate-700 hover:bg-slate-100"}`}
                    onClick={() => handleReaction(post.id, "dislike")}
                  >
                    <ThumbsDown className="size-4" />
                    Dislike
                  </Button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  )
}
