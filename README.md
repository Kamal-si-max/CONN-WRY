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

Open **www.connwry.com** with your browser to see the result.

## Admin user management

Set the server-side `ADMIN_EMAIL` environment variable to the email address of
an existing account that should have admin access. For multiple admins, use
Two admin accounts are included in the server-side allowlist. To add more
admins, use `ADMIN_EMAIL` or `ADMIN_EMAILS` with comma-separated email
addresses. Comparisons are trimmed and case-insensitive; invalid entries are
ignored.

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

## Migration history reconciliation

Do not run `pnpm db:migrate` until the checked-in migration history has been
reconciled against the target database. The current files contain two migrations
numbered `0002`; `0002_next_roulette` adds `post_likes.reaction` and profile
columns, while `0002_add_reaction_to_post_likes` adds the reaction column again.
`0004_add_profile_fields_to_profiles` also repeats profile columns. The journal
records only `0000`, `0001`, `0002_next_roulette`, and `0007`, omitting `0003`
through `0006`, and the latest snapshot stops at `0002`. The correct applied
history cannot be inferred from these files alone.

A read-only inspection of the locally configured database found no
`public.__drizzle_migrations` table. Its catalog currently has the main user,
profile, post, reaction, and poll tables (including profile fields and
suspension/reaction columns), but no `account_closures`, saved-post, event, or
helpdesk tables. This is only a snapshot of the configured target; do not assume
it describes production or any other environment.

Before proposing any repair, use a read-only connection to the exact target and:

1. Confirm the database/project/branch identity without copying connection
   strings or secrets into logs, tickets, or chat.
2. Inspect `drizzle.__drizzle_migrations` (if it exists), including each stored
   hash and timestamp. Compare each hash with the exact migration file contents
   and the journal tags; do not infer applied migrations from filenames alone.
3. Inspect the live catalog for the affected columns, tables, constraints, and
   indexes, then compare it with the schema and every SQL migration.
4. Preserve the query results and deployment history as evidence. Do not edit
   or delete historical migrations, reset the database, or apply SQL during this
   check.

After the existing state is established, restore a recent backup into an
isolated staging database/branch and validate a reviewed, forward-only
reconciliation against that copy. For a database that has already been used,
preserve its recorded history and add only the migration needed to move the
verified schema forward. Do not run that migration in production until the
staging result and production change window are explicitly reviewed.

The eventual account-closure migration, once reconciled and validated, stores a
minimal username and creation/closure timestamp snapshot outside the deleted
user row. User-initiated account closure and admin deletion record the closure
in the same transaction as existing content cleanup. Repeated deletion requests
cannot create duplicate closure records.

Suspended users lose existing sessions and are blocked from authenticated app
actions. Account closure removes the user's profile, posts, task/withdrawal
history, and authentication account. Withdrawal approval is manual: send the
payout with your payment provider, then mark it paid in the portal. Admin
balance adjustments are not provided.

## Resend email notifications

Forgot-password links on both `/sign-in` and `/admin` use Better Auth's
single-use, one-hour reset token and send email through Resend. Transactional
emails also cover account welcome, host request received/approved/rejected,
task reward credited, event RSVP confirmation, and withdrawal status changes.
Verify a sender domain/address with Resend, create an API key, then configure
these server-side variables in `CONN-WRY-main/.env.local` locally and in Vercel
for each deployed environment. Without both Resend variables, emails are not
delivered; notification delivery failures do not undo the saved app action.

New-task, new-event, and general-update broadcasts are not enabled because the
app does not yet have notification preferences or an unsubscribe flow. Events
also have no completion status transition yet, so event-completion emails are
not sent.

```text
RESEND_API_KEY=re_...
RESEND_FROM_EMAIL=Conn-Wry <security@your-verified-domain.com>
BETTER_AUTH_URL=https://your-production-domain
BETTER_AUTH_TRUSTED_ORIGINS=https://your-production-domain
```

Keep the Resend API key private; never prefix it with `NEXT_PUBLIC_` or commit it.
Restart the local Next.js server after changing `.env.local`. The reset email
link opens `/reset-password` to set and confirm a new password.

## Contact email and production domain

Set `CONTACT_EMAIL` to the real, approved support address to show it on the
Contact / Support page. It is intentionally blank in `.env.example`; do not
replace it with a guessed address. This public contact address is separate from
the Resend sender and API key.

For local development, use `BETTER_AUTH_URL=http://localhost:3000` and
`NEXT_PUBLIC_SITE_URL=http://localhost:3000`. In the Vercel Production
environment, set both to your canonical domain with the protocol included
(for example, `https://www.connwry.com`). Set `BETTER_AUTH_TRUSTED_ORIGINS` to
`https://connwry.com,https://www.connwry.com` and add any required
development/preview origins; do not use a wildcard. Both production domain
aliases are trusted by the server. Better Auth uses `BETTER_AUTH_URL` for its
base URL, and password-reset requests use the current site origin for their
reset callback.

Add `connwry.com` to the Vercel project's Domains settings and follow the exact
DNS records and domain verification instructions Vercel presents. No DNS
records are hardcoded here. Confirm the production domain is verified, assign
it as the production domain, and redeploy after setting the production
environment variables. Verify sign-in, sign-out, and a real password-reset
delivery after Resend sender verification before announcing email delivery.

The local checkout is on `main`; `origin/HEAD` currently points to `master`, and
both `main` and `master` exist on the remote. The repository alone cannot show
which branch Vercel deploys. Confirm the Production Branch in Vercel's Git
settings before merging or deploying; do not push or change deployment settings
as part of local verification.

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
