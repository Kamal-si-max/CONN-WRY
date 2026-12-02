WITH ranked_bios AS (
  SELECT
    "id",
    ROW_NUMBER() OVER (PARTITION BY "bio" ORDER BY "id") AS duplicate_rank
  FROM "profiles"
  WHERE "bio" IS NOT NULL
)
UPDATE "profiles"
SET "bio" = NULL
WHERE "id" IN (
  SELECT "id"
  FROM ranked_bios
  WHERE duplicate_rank > 1
);
--> statement-breakpoint
ALTER TABLE "profiles"
  ADD CONSTRAINT "profiles_bio_unique" UNIQUE("bio");
