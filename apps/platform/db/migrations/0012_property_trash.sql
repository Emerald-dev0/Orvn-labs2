-- Trash: soft-delete for properties with a 30-day retention window (2026-12-01).
-- A trashed property is hidden from every list (deleted_at is not null) and can be restored
-- until it is purged. Purging is a separate, explicit step (delete_forever / purge script).

ALTER TABLE "properties" ADD COLUMN "deleted_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "properties" ADD COLUMN "deleted_by" text;
--> statement-breakpoint
ALTER TABLE "properties" ADD CONSTRAINT "properties_deleted_by_user_id_fk"
	FOREIGN KEY ("deleted_by") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "properties_deleted_at_idx" ON "properties" ("deleted_at");