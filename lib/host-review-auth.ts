import "server-only"

import { getAdminUser } from "@/lib/admin-auth"

export const HOST_REVIEW_ADMIN_EMAILS = [
  "kamalsdobal@gmail.com",
  "gujjaranshu626@gmail.com",
]

export function isHostReviewAdminEmail(email: string | null | undefined) {
  return Boolean(email && HOST_REVIEW_ADMIN_EMAILS.includes(email.trim().toLowerCase()))
}

export async function getHostReviewAdmin() {
  const admin = await getAdminUser()
  return isHostReviewAdminEmail(admin?.email) ? admin : null
}