import { betterAuth } from "better-auth"
import { APIError } from "better-auth/api"
import { Pool } from "pg"

const baseURL =
  process.env.BETTER_AUTH_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.V0_RUNTIME_URL || "http://localhost:3000")

function toOrigin(value: string | undefined) {
  if (!value) return undefined

  try {
    const url = new URL(
      value.includes("://") ? value : `https://${value}`,
    )
    if (url.protocol !== "https:" && url.protocol !== "http:") return undefined
    return url.origin
  } catch {
    console.warn("Ignoring invalid Better Auth trusted origin:", value)
    return undefined
  }
}

const configuredTrustedOrigins =
  process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(",")
    .map((origin) => toOrigin(origin.trim()))
    .filter((origin): origin is string => Boolean(origin)) ?? []

const trustedOrigins = Array.from(
  new Set(
    [
      toOrigin(baseURL),
      toOrigin(process.env.V0_RUNTIME_URL),
      toOrigin(process.env.VERCEL_URL),
      toOrigin(process.env.VERCEL_BRANCH_URL),
      toOrigin(process.env.VERCEL_PROJECT_PRODUCTION_URL),
      ...configuredTrustedOrigins,
      "https://connwry.com",
      "https://www.connwry.com",
      "http://localhost:3000",
    ].filter((origin): origin is string => Boolean(origin)),
  ),
)

export const auth = betterAuth({
  database: new Pool({ connectionString: process.env.DATABASE_URL }),
  baseURL,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    sendResetPassword: async ({ user, url }) => {
      const apiKey = process.env.RESEND_API_KEY
      const from = process.env.RESEND_FROM_EMAIL
      if (!apiKey || !from) {
        console.error(
          "Password reset email not sent: configure RESEND_API_KEY and RESEND_FROM_EMAIL.",
        )
        throw APIError.from("INTERNAL_SERVER_ERROR", {
          message:
            "Password reset email is not configured. Set RESEND_API_KEY and RESEND_FROM_EMAIL.",
          code: "PASSWORD_RESET_EMAIL_NOT_CONFIGURED",
        })
      }

      const safeName = user.name.replace(/[&<>"']/g, (character) => {
        const entities: Record<string, string> = {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }
        return entities[character]
      })
      const safeUrl = url.replace(/&/g, "&amp;").replace(/"/g, "&quot;")
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from,
          to: [user.email],
          subject: "Reset your Conn-Wry password",
          html: `<p>Hi ${safeName || "there"},</p><p>We received a request to reset your Conn-Wry password. Use the button below to choose a new password. This link expires in one hour.</p><p><a href="${safeUrl}" style="display:inline-block;padding:12px 20px;background:#171717;color:#ffffff;text-decoration:none;border-radius:8px">Reset password</a></p><p>If you did not request this, you can ignore this email.</p>`,
          text: `Hi ${user.name || "there"},\n\nReset your Conn-Wry password using this link (it expires in one hour):\n${url}\n\nIf you did not request this, you can ignore this email.`,
        }),
      })

      if (!response.ok) {
        console.error("Password reset email delivery failed with status:", response.status)
        throw new Error("Could not send password reset email")
      }
    },
  },
  ...(process.env.NODE_ENV === "development"
    ? {
        advanced: {
          defaultCookieAttributes: {
            sameSite: "none" as const,
            secure: true,
          },
        },
      }
    : {}),
})
