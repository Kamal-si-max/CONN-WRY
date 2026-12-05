import "server-only"

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const defaultAdminEmails = [
  "gujjaranshu626@gmail.com",
  "kamalsdobal@gmail.com",
]

const configuredAdminEmails = [
  ...defaultAdminEmails,
  process.env.ADMIN_EMAIL,
  process.env.ADMIN_EMAILS,
]
  .flatMap((value) => value?.split(",") ?? [])
  .map((email) => email.trim().toLowerCase())
  .filter((email) => email.length <= 320 && emailPattern.test(email))

export const adminEmail = configuredAdminEmails[0] ?? null

export function isAdminEmail(email: string | null | undefined) {
  return Boolean(
    email && configuredAdminEmails.includes(email.trim().toLowerCase()),
  )
}

export function hasConfiguredAdmins() {
  return configuredAdminEmails.length > 0
}
