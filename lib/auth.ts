import { betterAuth } from "better-auth"
import { Pool } from "pg"
import { normalizeSiteUrl } from "@/lib/site-url"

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
  emailAndPassword: {
    enabled: true,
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
