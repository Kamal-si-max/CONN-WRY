import "server-only"

import { normalizeSiteUrl } from "@/lib/site-url"
import { HOST_REVIEW_ADMIN_EMAILS } from "@/lib/host-review-auth"

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }
    return entities[character]
  })
}

async function sendEmail(to: string | string[], subject: string, html: string, text: string) {
  const apiKey = process.env.RESEND_API_KEY
  const from = process.env.RESEND_FROM_EMAIL
  if (!apiKey || !from) throw new Error("Resend email is not configured")

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to: Array.isArray(to) ? to : [to], subject, html, text }),
  })

  if (!response.ok) {
    console.error("Host workflow email delivery failed with status:", response.status)
    throw new Error("Could not send host workflow email")
  }
}

export async function sendUserNotification(name: string, email: string, subject: string, message: string) {
  const greetingName = name || "there"
  const safeName = escapeHtml(greetingName)
  const safeMessage = escapeHtml(message)
  await sendEmail(
    email,
    subject,
    `<p>Hi ${safeName},</p><p>${safeMessage}</p><p>- Conn-Wry</p>`,
    `Hi ${greetingName},\n\n${message}\n\n- Conn-Wry`,
  )
}

export async function sendHostRequestNotification(name: string, applicantEmail: string) {
  const siteUrl =
    normalizeSiteUrl(process.env.BETTER_AUTH_URL) ??
    normalizeSiteUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    "https://www.connwry.com"
  const adminUrl = `${siteUrl}/admin`
  const safeName = escapeHtml(name || "New applicant")
  const safeEmail = escapeHtml(applicantEmail)
  await sendEmail(
    [...HOST_REVIEW_ADMIN_EMAILS],
    "New Conn-Wry host account request",
    `<p>${safeName} (${safeEmail}) requested host access.</p><p><a href="${adminUrl}">Review the request in the admin portal</a></p>`,
    `${name || "New applicant"} (${applicantEmail}) requested host access.\n\nReview: ${adminUrl}`,
  )
}

export async function sendHostApprovalEmail(name: string, email: string) {
  const siteUrl =
    normalizeSiteUrl(process.env.BETTER_AUTH_URL) ??
    normalizeSiteUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    "https://www.connwry.com"
  const signInUrl = `${siteUrl}/sign-in`
  const safeName = escapeHtml(name || "there")
  await sendEmail(
    email,
    "Your Conn-Wry host account is approved",
    `<p>Hi ${safeName},</p><p>Your Conn-Wry host account has been approved. You can now sign in and publish events or submit tasks for review.</p><p><a href="${signInUrl}">Sign in to Conn-Wry</a></p>`,
    `Hi ${name || "there"},\n\nYour Conn-Wry host account has been approved. You can now sign in and publish events or submit tasks for review.\n\nSign in: ${signInUrl}`,
  )
}

export async function sendHostRequestReceivedEmail(name: string, email: string) {
  const siteUrl =
    normalizeSiteUrl(process.env.BETTER_AUTH_URL) ??
    normalizeSiteUrl(process.env.VERCEL_PROJECT_PRODUCTION_URL) ??
    "https://www.connwry.com"
  const safeName = escapeHtml(name || "there")
  await sendEmail(
    email,
    "We received your Conn-Wry host request",
    `<p>Hi ${safeName},</p><p>We received your request for host access. An admin will review it and email you when a decision is made.</p><p><a href="${siteUrl}/dashboard">Visit your Conn-Wry dashboard</a></p>`,
    `Hi ${name || "there"},\n\nWe received your request for host access. An admin will review it and email you when a decision is made.\n\nDashboard: ${siteUrl}/dashboard`,
  )
}