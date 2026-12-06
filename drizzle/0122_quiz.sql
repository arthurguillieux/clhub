CREATE TABLE "quiz" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid,
	"title" text NOT NULL,
	"description" text,
	"status" text DEFAULT 'draft' NOT NULL,
	"kind" text DEFAULT 'quiz' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "quiz_answer" (
	"play_id" uuid NOT NULL,
	"question_id" uuid NOT NULL,
	"answer" jsonb,
	"points" integer DEFAULT 0 NOT NULL,
	"correct" boolean DEFAULT false NOT NULL,
	"ms" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "quiz_answer_play_id_question_id_pk" PRIMARY KEY("play_id","question_id")
);
--> statement-breakpoint
CREATE TABLE "quiz_play" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quiz_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"mode" text DEFAULT 'solo' NOT NULL,
	"attempt_no" integer DEFAULT 1 NOT NULL,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone,
	"score" integer DEFAULT 0 NOT NULL,
	"max_score" integer DEFAULT 0 NOT NULL,
	"total_ms" integer DEFAULT 0 NOT NULL,
	"room_code" text
);
--> statement-breakpoint
CREATE TABLE "quiz_question" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"quiz_id" uuid NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"prompt" text NOT NULL,
	"kind" text NOT NULL,
	"config" jsonb NOT NULL,
	"points" integer DEFAULT 100 NOT NULL,
	"time_limit" integer,
	"media_kind" text DEFAULT 'none' NOT NULL,
	"media_path" text,
	"source_question_id" uuid
);
--> statement-breakpoint
ALTER TABLE "quiz" ADD CONSTRAINT "quiz_author_id_member_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_answer" ADD CONSTRAINT "quiz_answer_play_id_quiz_play_id_fk" FOREIGN KEY ("play_id") REFERENCES "public"."quiz_play"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_answer" ADD CONSTRAINT "quiz_answer_question_id_quiz_question_id_fk" FOREIGN KEY ("question_id") REFERENCES "public"."quiz_question"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_play" ADD CONSTRAINT "quiz_play_quiz_id_quiz_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quiz"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_play" ADD CONSTRAINT "quiz_play_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "quiz_question" ADD CONSTRAINT "quiz_question_quiz_id_quiz_id_fk" FOREIGN KEY ("quiz_id") REFERENCES "public"."quiz"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "quiz_status_idx" ON "quiz" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "quiz_play_attempt_idx" ON "quiz_play" USING btree ("quiz_id","member_id","mode","attempt_no");--> statement-breakpoint
CREATE INDEX "quiz_play_quiz_idx" ON "quiz_play" USING btree ("quiz_id","finished_at");--> statement-breakpoint
CREATE INDEX "quiz_question_quiz_idx" ON "quiz_question" USING btree ("quiz_id","position");