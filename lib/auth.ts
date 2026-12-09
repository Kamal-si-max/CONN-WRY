import { betterAuth } from "better-auth"
import { APIError } from "better-auth/api"
import { and, eq } from "drizzle-orm"
import { Pool } from "pg"
import { db } from "@/lib/db"
import { hostRequests } from "@/lib/db/schema"
import { normalizeSiteUrl } from "@/lib/site-url"
import { sendUserNotification } from "@/lib/host-email"

const baseURL =
  normalizeSiteUrl(process.env.BETTER_AUTH_URL) ||
  normalizeSiteUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ||
  normalizeSiteUrl(process.env.VERCEL_URL) ||
  normalizeSiteUrl(process.env.V0_RUNTIME_URL) ||
  "http://localhost:3000"

const configuredTrustedOrigins =
  process.env.BETTER_AUTH_TRUSTED_ORIGINS?.split(",")
    .map((origin) => normalizeSiteUrl(origin.trim()))
    .filter((origin): origin is string => Boolean(origin)) ?? []

const trustedOrigins = Array.from(
  new Set(
    [
      normalizeSiteUrl(baseURL),
      normalizeSiteUrl(process.env.V0_RUNTIME_URL),
      normalizeSiteUrl(process.env.VERCEL_URL),
      normalizeSiteUrl(process.env.VERCEL_BRANCH_URL),
      normalizeSiteUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL),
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
  databaseHooks: {
    user: {
      create: {
        after: async (createdUser) => {
          try {
            await sendUserNotification(
              createdUser.name,
              createdUser.email,
              "Welcome to Conn-Wry",
              "Your account is ready. Sign in to explore tasks, events, and the community.",
            )
          } catch (error) {
            console.error("Account was created but the welcome email failed", error)
          }
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const [hostRequest] = await db
            .select({ status: hostRequests.status })
            .from(hostRequests)
            .where(eq(hostRequests.userId, session.userId))
            .limit(1)

          if (hostRequest?.status === "pending") {
            throw APIError.from("FORBIDDEN", {
              message: "Host account approval is pending. You can sign in after an admin approves your request.",
              code: "HOST_APPROVAL_PENDING",
            })
          }
        },
      },
    },
  },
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
