CREATE TABLE "event_registrations" (
	"id" serial PRIMARY KEY NOT NULL,
	"eventId" integer NOT NULL,
	"userId" text NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "event_registrations_eventId_events_id_fk" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE cascade,
	CONSTRAINT "event_registrations_userId_user_id_fk" FOREIGN KEY ("userId") REFERENCES "user"("id") ON DELETE cascade
);
CREATE UNIQUE INDEX "event_registrations_event_user_unique" ON "event_registrations" USING btree ("eventId","userId");