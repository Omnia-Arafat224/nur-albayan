ALTER TABLE "album_words" ADD COLUMN "box" smallint DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "album_words" ADD COLUMN "seen_on" date;