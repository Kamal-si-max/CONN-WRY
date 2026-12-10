export type ShareType = "event" | "task" | "post"

export function getShareTarget(type: string, rawId: string) {
  if (!/^\d+$/.test(rawId)) return null
  const id = Number(rawId)
  if (!Number.isSafeInteger(id) || id < 1) return null

  if (type === "event") return `/events?event=${id}`
  if (type === "task") return `/dashboard/overview?task=${id}`
  if (type === "post") return `/posts/${id}`
  return null
}

export function getSharePath(type: ShareType, id: number, referralCode?: string | null) {
  const referral = referralCode ? `?ref=${encodeURIComponent(referralCode)}` : ""
  return `/share/${type}/${id}${referral}`
}

export function sanitizeShareTarget(value: string | null | undefined) {
  if (!value) return null
  const eventMatch = value.match(/^\/events\?event=(\d+)$/)
  if (eventMatch) return getShareTarget("event", eventMatch[1])

  const taskMatch = value.match(/^\/dashboard\/overview\?task=(\d+)$/)
  if (taskMatch) return getShareTarget("task", taskMatch[1])

  const postMatch = value.match(/^\/posts\/(\d+)$/)
  if (postMatch) return getShareTarget("post", postMatch[1])

  return null
}