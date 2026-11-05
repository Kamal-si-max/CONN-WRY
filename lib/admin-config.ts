import "server-only"

const configuredAdminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? ""
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export const adminEmail =
  configuredAdminEmail.length <= 320 && emailPattern.test(configuredAdminEmail)
    ? configuredAdminEmail
    : null

export function isAdminEmail(email: string | null | undefined) {
  return Boolean(
    adminEmail &&
      email &&
      email.trim().toLowerCase() === adminEmail,
  )
}

export function hasConfiguredAdmins() {
  return adminEmail !== null
}
