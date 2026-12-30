CREATE TABLE "guardians" (
	"profile_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"linked_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guardians_profile_id_student_id_pk" PRIMARY KEY("profile_id","student_id")
);
--> statement-breakpoint
ALTER TABLE "guardians" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "guardians" ADD CONSTRAINT "guardians_profile_id_profiles_id_fk" FOREIGN KEY ("profile_id") REFERENCES "public"."profiles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guardians" ADD CONSTRAINT "guardians_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- The parent's role, on a database that already has the others (an empty one gets it from the seed).
INSERT INTO "roles" ("key", "position") SELECT 'parent', 3 WHERE EXISTS (SELECT 1 FROM "roles") ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "roles_i18n" ("entity_key", "locale", "label")
SELECT 'parent', l."code", v.label FROM (VALUES ('ar', 'ولي أمر'), ('en', 'Parent')) AS v(code, label)
JOIN "locales" l ON l."code" = v.code
WHERE EXISTS (SELECT 1 FROM "roles" WHERE "key" = 'parent') ON CONFLICT DO NOTHING;--> statement-breakpoint
INSERT INTO "role_permissions" ("role_key", "permission_key")
SELECT 'parent', p."key" FROM "permissions" p
WHERE p."key" IN ('content.read', 'reports.view', 'progress.own') AND EXISTS (SELECT 1 FROM "roles" WHERE "key" = 'parent')
ON CONFLICT DO NOTHING;
