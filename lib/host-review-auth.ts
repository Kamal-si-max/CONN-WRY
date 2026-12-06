import "server-only"

import { getAdminUser } from "@/lib/admin-auth"

export const HOST_REVIEW_ADMIN_EMAIL = "kamalsdobal@gmail.com"

export async function getHostReviewAdmin() {
  const admin = await getAdminUser()
  return admin?.email.trim().toLowerCase() === HOST_REVIEW_ADMIN_EMAIL ? admin : null
}