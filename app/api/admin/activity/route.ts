import { NextResponse } from "next/server"
import { and, count, gte, lt, sql } from "drizzle-orm"
import { getAdminUser } from "@/lib/admin-auth"
import { db } from "@/lib/db"
import { accountClosures, user } from "@/lib/db/schema"

const PAGE_SIZE = 50

function getLocalDateParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date)
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]))

  return {
    year: Number(values.year),
    month: Number(values.month),
    day: Number(values.day),
    hour: Number(values.hour),
    minute: Number(values.minute),
    second: Number(values.second),
  }
}

function localMidnightToUtc(year: number, month: number, day: number, timeZone: string) {
  const target = Date.UTC(year, month - 1, day)
  let guess = target

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const local = getLocalDateParts(new Date(guess), timeZone)
    const localAsUtc = Date.UTC(
      local.year,
      local.month - 1,
      local.day,
      local.hour,
      local.minute,
      local.second,
    )
    const adjusted = target - (localAsUtc - guess)
    if (adjusted === guess) break
    guess = adjusted
  }

  return new Date(guess)
}

function getTodayBounds(timeZone: string, now: Date) {
  const today = getLocalDateParts(now, timeZone)
  const tomorrow = new Date(Date.UTC(today.year, today.month - 1, today.day + 1))

  return {
    start: localMidnightToUtc(today.year, today.month, today.day, timeZone),
    end: localMidnightToUtc(
      tomorrow.getUTCFullYear(),
      tomorrow.getUTCMonth() + 1,
      tomorrow.getUTCDate(),
      timeZone,
    ),
  }
}

export async function GET(request: Request) {
  if (!(await getAdminUser())) {
    return NextResponse.json({ error: "Admin access required" }, { status: 403 })
  }

  const rawPage = new URL(request.url).searchParams.get("page") ?? "1"
  if (!/^[1-9]\d*$/.test(rawPage)) {
    return NextResponse.json({ error: "Invalid page" }, { status: 400 })
  }

  const page = Number(rawPage)
  const offset = (page - 1) * PAGE_SIZE
  if (!Number.isSafeInteger(offset) || offset > 10_000_000) {
    return NextResponse.json({ error: "Invalid page" }, { status: 400 })
  }

  const timeZone = process.env.APP_TIMEZONE?.trim() || "UTC"

  try {
    const { start, end } = getTodayBounds(timeZone, new Date())
    const [
      createdActiveToday,
      createdClosedToday,
      closedToday,
      activeCount,
      closedCount,
      activityResult,
    ] =
      await Promise.all([
        db
          .select({ total: count() })
          .from(user)
          .where(and(gte(user.createdAt, start), lt(user.createdAt, end))),
        db
          .select({ total: count() })
          .from(accountClosures)
          .where(
            and(
              gte(accountClosures.accountCreatedAt, start),
              lt(accountClosures.accountCreatedAt, end),
            ),
          ),
        db
          .select({ total: count() })
          .from(accountClosures)
          .where(and(gte(accountClosures.closedAt, start), lt(accountClosures.closedAt, end))),
        db.select({ total: count() }).from(user),
        db.select({ total: count() }).from(accountClosures),
        db.execute(sql`
          WITH activities AS (
            SELECT
              COALESCE(profiles.username, 'Unknown user') AS username,
              "user"."createdAt" AS "createdAt",
              'Active'::text AS status,
              NULL::timestamp AS "closedAt",
              "user"."createdAt" AS sort_at
            FROM "user"
            LEFT JOIN profiles ON profiles."userId" = "user".id
            WHERE NOT EXISTS (
              SELECT 1
              FROM account_closures
              WHERE account_closures."userId" = "user".id
            )
            UNION ALL
            SELECT
              username,
              "accountCreatedAt" AS "createdAt",
              'Closed'::text AS status,
              "closedAt",
              "closedAt" AS sort_at
            FROM account_closures
          )
          SELECT username, "createdAt", status, "closedAt"
          FROM activities
          ORDER BY sort_at DESC
          LIMIT ${PAGE_SIZE} OFFSET ${offset}
        `),
      ])

    return NextResponse.json({
      todayNewAccounts:
        (createdActiveToday[0]?.total ?? 0) + (createdClosedToday[0]?.total ?? 0),
      todayClosedAccounts: closedToday[0]?.total ?? 0,
      accounts: activityResult.rows,
      total: (activeCount[0]?.total ?? 0) + (closedCount[0]?.total ?? 0),
      page,
      pageSize: PAGE_SIZE,
      timeZone,
    })
  } catch (error) {
    console.error("Could not load admin account activity:", error)
    return NextResponse.json({ error: "Could not load account activity" }, { status: 500 })
  }
}
