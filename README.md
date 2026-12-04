# CONN-WRY

This is a [Next.js](https://nextjs.org) project bootstrapped with [v0](https://v0.app).

## Built with v0

This repository is linked to a [v0](https://v0.app) project. You can continue developing by visiting the link below -- start new chats to make changes, and v0 will push commits directly to this repo. Every merge to `main` will automatically deploy.

[Continue working on v0 →](https://v0.app/chat/projects/prj_4BOsvJaLx4A1bTF1an42hDiLDX6K)

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

## Admin user management

Set the server-side `ADMIN_EMAIL` environment variable to the email address of
an existing account that should have admin access. Comparisons are trimmed and
case-insensitive. An invalid or missing value disables admin access.

For local development, add `ADMIN_EMAIL=your-existing-account@example.com` to
`.env.local` (replace the example with the email used by your registered
account), then restart `pnpm dev`. For deployment, add the same server-side
variable in your hosting provider's environment settings and redeploy. Do not
put this value in client-side code or a `NEXT_PUBLIC_` variable.

```text
ADMIN_EMAIL=admin@example.com
APP_TIMEZONE=UTC
```

Never use a `NEXT_PUBLIC_` variable for admin configuration. The user sign-in
page links to a separate admin sign-in at `/admin`; authorized admins are sent
to `/admin/dashboard`. The dashboard API checks the Better Auth session and
admin email on every request. It displays account activity using the configured
`APP_TIMEZONE` (UTC by default), with usernames and dates only. Existing admin
management, withdrawal review, and task management remain available at `/admin`.

Ensure the existing migrations `drizzle/0005_add_phone_number_to_profiles.sql`
and `drizzle/0006_admin_operations.sql` (and the earlier baseline) are applied.
Then run `pnpm db:migrate` with `DATABASE_URL` set. This applies
`drizzle/0007_account_closure_audit.sql`,
which stores a minimal username and creation/closure timestamp snapshot outside
the deleted user row. User-initiated account closure and existing admin deletion
record the closure in the same transaction as the existing content cleanup.
Repeated deletion requests cannot create duplicate closure records.

Suspended users lose existing sessions and are blocked from authenticated app
actions. Account closure removes the user's profile, posts, task/withdrawal
history, and authentication account. Withdrawal approval is manual: send the
payout with your payment provider, then mark it paid in the portal. Admin
balance adjustments are not provided.

## Password reset email

Forgot-password links on both `/sign-in` and `/admin` use Better Auth's
single-use, one-hour reset token and send email through Resend. Verify a sender
domain/address with Resend, create a Resend API key, then configure these
server-side variables in local `.env.local` and in Vercel for the environments
you deploy. Without both Resend variables, no reset email is delivered; the
confirmation remains generic to avoid revealing whether an email is registered.

```text
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=Conn-Wry <security@your-verified-domain.com>
BETTER_AUTH_URL=https://www.connwry.com
BETTER_AUTH_TRUSTED_ORIGINS=https://connwry.com,https://www.connwry.com
```

Keep the Resend API key private; never prefix it with `NEXT_PUBLIC_` or commit it.
Restart the local Next.js server after changing `.env.local`. The reset email
link opens `/reset-password` to set and confirm a new password.

For Vercel Production, set `BETTER_AUTH_URL` and `NEXT_PUBLIC_SITE_URL` to
`https://www.connwry.com`. Both `https://connwry.com` and
`https://www.connwry.com` are trusted auth origins.

For Vercel preview/branch deployments, Better Auth trusts the exact origins
provided by Vercel's `VERCEL_URL` and `VERCEL_BRANCH_URL` variables. If a custom
deployment alias still returns `Invalid origin`, add its exact origin to the
server-side `BETTER_AUTH_TRUSTED_ORIGINS` variable (comma-separated for multiple
origins), for example `https://your-project-git-branch.vercel.app`, then
redeploy. Do not use a wildcard origin.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Learn More

To learn more, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.
- [v0 Documentation](https://v0.app/docs) - learn about v0 and how to use it.
