CREATE TABLE "reco" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"shelf" text NOT NULL,
	"scope" text,
	"title" text NOT NULL,
	"creator" text,
	"year" integer,
	"link" text,
	"image_path" text,
	"external_ref" text,
	"created_by_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reco_comment" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reco_id" uuid NOT NULL,
	"author_id" uuid NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "reco_voice" (
	"reco_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reco_voice_reco_id_member_id_pk" PRIMARY KEY("reco_id","member_id")
);
--> statement-breakpoint
CREATE TABLE "reco_wish" (
	"reco_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reco_wish_reco_id_member_id_pk" PRIMARY KEY("reco_id","member_id")
);
--> statement-breakpoint
ALTER TABLE "reco" ADD CONSTRAINT "reco_created_by_id_member_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."member"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reco_comment" ADD CONSTRAINT "reco_comment_reco_id_reco_id_fk" FOREIGN KEY ("reco_id") REFERENCES "public"."reco"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reco_comment" ADD CONSTRAINT "reco_comment_author_id_member_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reco_voice" ADD CONSTRAINT "reco_voice_reco_id_reco_id_fk" FOREIGN KEY ("reco_id") REFERENCES "public"."reco"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reco_voice" ADD CONSTRAINT "reco_voice_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reco_wish" ADD CONSTRAINT "reco_wish_reco_id_reco_id_fk" FOREIGN KEY ("reco_id") REFERENCES "public"."reco"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reco_wish" ADD CONSTRAINT "reco_wish_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "reco_shelf_idx" ON "reco" USING btree ("shelf");--> statement-breakpoint
CREATE INDEX "reco_external_ref_idx" ON "reco" USING btree ("external_ref");--> statement-breakpoint
CREATE INDEX "reco_comment_reco_idx" ON "reco_comment" USING btree ("reco_id");