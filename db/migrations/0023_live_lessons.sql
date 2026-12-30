CREATE TABLE "live_answers" (
	"lesson_id" uuid NOT NULL,
	"round" integer NOT NULL,
	"student_id" uuid NOT NULL,
	"item" text NOT NULL,
	"ms" integer NOT NULL,
	CONSTRAINT "live_answers_lesson_id_round_student_id_pk" PRIMARY KEY("lesson_id","round","student_id")
);
--> statement-breakpoint
ALTER TABLE "live_answers" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "live_lessons" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"classroom_id" uuid NOT NULL,
	"state" jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"teacher_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "live_lessons" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "live_people" (
	"lesson_id" uuid NOT NULL,
	"student_id" uuid NOT NULL,
	"seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"stars" integer DEFAULT 0 NOT NULL,
	"claps" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "live_people_lesson_id_student_id_pk" PRIMARY KEY("lesson_id","student_id")
);
--> statement-breakpoint
ALTER TABLE "live_people" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "live_answers" ADD CONSTRAINT "live_answers_lesson_id_live_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."live_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_answers" ADD CONSTRAINT "live_answers_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_lessons" ADD CONSTRAINT "live_lessons_classroom_id_classrooms_id_fk" FOREIGN KEY ("classroom_id") REFERENCES "public"."classrooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_people" ADD CONSTRAINT "live_people_lesson_id_live_lessons_id_fk" FOREIGN KEY ("lesson_id") REFERENCES "public"."live_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "live_people" ADD CONSTRAINT "live_people_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "live_answers_student_idx" ON "live_answers" USING btree ("student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "live_lessons_open_idx" ON "live_lessons" USING btree ("classroom_id") WHERE "live_lessons"."ended_at" is null;