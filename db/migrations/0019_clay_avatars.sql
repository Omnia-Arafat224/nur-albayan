ALTER TABLE "profiles" ADD COLUMN "avatar" text;--> statement-breakpoint
-- The children's person avatars (public/avatars), for learners to pick; added once, after the letters and icons.
INSERT INTO "avatars" ("kind", "value", "position")
SELECT 'asset', v.value, v.position FROM (VALUES ('kid-1', 100), ('kid-2', 101), ('kid-3', 102), ('kid-4', 103), ('kid-5', 104), ('kid-6', 105), ('kid-7', 106), ('kid-8', 107)) AS v(value, position)
WHERE NOT EXISTS (SELECT 1 FROM "avatars" a WHERE a."kind" = 'asset' AND a."value" = v.value);
