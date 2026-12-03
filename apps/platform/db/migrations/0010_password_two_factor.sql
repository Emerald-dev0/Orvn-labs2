-- Password + two-factor (founder decision 2026-12-01, amends D01).
-- Adds the columns Better Auth needs for email/password sign-in and the TOTP second factor.
-- Hand-managed so the column names match db/auth-schema.ts (camelCase property → snake_case column).

-- 1. user.two_factor_enabled: whether the account has a second factor enrolled.
ALTER TABLE "user" ADD COLUMN "two_factor_enabled" boolean DEFAULT false NOT NULL;
--> statement-breakpoint

-- 2. two_factor: TOTP secret + hashed backup codes, one row per enrolled user.
CREATE TABLE "two_factor" (
	"id" text PRIMARY KEY NOT NULL,
	"secret" text NOT NULL,
	"backup_codes" text NOT NULL,
	"user_id" text NOT NULL,
	"verified" boolean DEFAULT true NOT NULL,
	"failed_verification_count" integer DEFAULT 0 NOT NULL,
	"locked_until" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "two_factor" ADD CONSTRAINT "two_factor_user_id_user_id_fk"
	FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
CREATE INDEX "two_factor_secret_idx" ON "two_factor" ("secret");
--> statement-breakpoint
CREATE INDEX "two_factor_user_id_idx" ON "two_factor" ("user_id");