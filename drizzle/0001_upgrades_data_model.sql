CREATE TYPE "public"."item_energy" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "public"."list_kind" AS ENUM('normal', 'inbox', 'checklist');--> statement-breakpoint
CREATE TABLE "completions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"item_id" uuid,
	"completed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recordings" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"item_id" uuid NOT NULL,
	"mime_type" varchar(100) NOT NULL,
	"audio" "bytea" NOT NULL,
	CONSTRAINT "recordings_item_id_unique" UNIQUE("item_id")
);
--> statement-breakpoint
CREATE TABLE "steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"title" varchar(300) NOT NULL,
	"done" boolean DEFAULT false NOT NULL,
	"position" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_settings" (
	"user_id" text PRIMARY KEY NOT NULL,
	"theme" varchar(10) DEFAULT 'system' NOT NULL,
	"show_garden" boolean DEFAULT true NOT NULL,
	"show_pip" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "done_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "due_date" date;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "snoozed_until" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "leave_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "travel_minutes" integer;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "shelved_until" date;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "today_date" date;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "energy" "item_energy";--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "guess_minutes" integer;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "spent_seconds" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "resume_note" varchar(200);--> statement-breakpoint
ALTER TABLE "items" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "lists" ADD COLUMN "kind" "list_kind" DEFAULT 'normal' NOT NULL;--> statement-breakpoint
ALTER TABLE "lists" ADD COLUMN "deleted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "completions" ADD CONSTRAINT "completions_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "completions" ADD CONSTRAINT "completions_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordings" ADD CONSTRAINT "recordings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recordings" ADD CONSTRAINT "recordings_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "steps" ADD CONSTRAINT "steps_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_settings" ADD CONSTRAINT "user_settings_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "completions_user_id_idx" ON "completions" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "completions_item_id_idx" ON "completions" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "recordings_user_id_idx" ON "recordings" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "steps_item_id_idx" ON "steps" USING btree ("item_id");--> statement-breakpoint
UPDATE "items" SET "done_at" = "created_at" WHERE "done" = true AND "done_at" IS NULL;