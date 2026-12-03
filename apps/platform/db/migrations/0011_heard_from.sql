-- "Where did you hear about us?" on the early-access form (2026-12-01).
-- Optional free-text; one column on the operator-only beta_applications table.

ALTER TABLE "beta_applications" ADD COLUMN "heard_from" text;