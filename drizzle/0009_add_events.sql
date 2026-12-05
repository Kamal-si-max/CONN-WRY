CREATE TABLE "events" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"category" text NOT NULL,
	"description" text NOT NULL,
	"date" text NOT NULL,
	"status" text DEFAULT 'Upcoming' NOT NULL,
	"createdAt" timestamp DEFAULT now() NOT NULL
);