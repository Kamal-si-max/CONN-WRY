ALTER TABLE "events" ADD COLUMN "hostId" text;
ALTER TABLE "events" ADD CONSTRAINT "events_hostId_user_id_fk" FOREIGN KEY ("hostId") REFERENCES "user"("id") ON DELETE SET NULL;
CREATE INDEX "events_host_id_idx" ON "events" USING btree ("hostId");

ALTER TABLE "tasks" ADD COLUMN "hostId" text;
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_hostId_user_id_fk" FOREIGN KEY ("hostId") REFERENCES "user"("id") ON DELETE SET NULL;
CREATE INDEX "tasks_host_id_idx" ON "tasks" USING btree ("hostId");

CREATE TABLE "host_requests" (
	"id" serial PRIMARY KEY NOT NULL,
	"userId" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"requestedAt" timestamp DEFAULT now() NOT NULL,
	"reviewedAt" timestamp,
	"reviewedBy" text,
	"notificationSentAt" timestamp,
	CONSTRAINT "host_requests_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE cascade,
	CONSTRAINT "host_requests_reviewedBy_user_id_fk" FOREIGN KEY ("reviewedBy") REFERENCES "user"("id") ON DELETE set null
);
CREATE UNIQUE INDEX "host_requests_user_unique" ON "host_requests" USING btree ("userId");
CREATE INDEX "host_requests_status_idx" ON "host_requests" USING btree ("status");