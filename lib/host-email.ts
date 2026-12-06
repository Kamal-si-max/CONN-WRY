import "server-only"

import { normalizeSiteUrl } from "@/lib/site-url"

export async function sendHostApprovalEmail(name: string, email: string) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL
  if (!apiKey || !from) throw new Error("Resend email is not configured")

  const siteUrl =
    normalizeSiteUrl(process.env.BETTER_AUTH_URL) ??
    normalizeSiteUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    "https://www.connwry.com"
  const signInUrl = `${siteUrl}/sign-in`
  const safeName = name.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }
    return entities[character]
  })

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: "Your Conn-Wry host account is approved",
      html: `<p>Hi ${safeName || "there"},</p><p>Your Conn-Wry host account has been approved. You can now sign in and publish events or submit tasks for review.</p><p><a href="${signInUrl}">Sign in to Conn-Wry</a></p>`,
      text: `Hi ${name || "there"},\n\nYour Conn-Wry host account has been approved. You can now sign in and publish events or submit tasks for review.\n\nSign in: ${signInUrl}`,
    }),
  })

  if (!response.ok) {
    console.error("Host approval email delivery failed with status:", response.status)
    throw new Error("Could not send host approval email")
  }
}