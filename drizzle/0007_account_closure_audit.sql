CREATE TABLE "account_closures" (
  "id" serial PRIMARY KEY NOT NULL,
  "userId" text NOT NULL,
  "username" text NOT NULL,
  "accountCreatedAt" timestamp NOT NULL,
  "closedAt" timestamp DEFAULT now() NOT NULL,
  "closedBy" text DEFAULT 'user' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "account_closures_user_id_unique" ON "account_closures" USING btree ("userId");
--> statement-breakpoint
CREATE INDEX "account_closures_closed_at_idx" ON "account_closures" USING btree ("closedAt");
