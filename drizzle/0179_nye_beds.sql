CREATE TABLE "nye_bed" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"edition_id" uuid NOT NULL,
	"owner_guest_id" uuid,
	"kind" text DEFAULT 'place' NOT NULL,
	"label" text NOT NULL,
	"qty" integer DEFAULT 1 NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "nye_bed_request" (
	"bed_id" uuid NOT NULL,
	"guest_id" uuid NOT NULL,
	"status" text DEFAULT 'asked' NOT NULL,
	"note" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "nye_bed_request_bed_id_guest_id_pk" PRIMARY KEY("bed_id","guest_id")
);
--> statement-breakpoint
ALTER TABLE "nye_guest" ADD COLUMN "sleep_self" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "nye_bed" ADD CONSTRAINT "nye_bed_edition_id_nye_edition_id_fk" FOREIGN KEY ("edition_id") REFERENCES "public"."nye_edition"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nye_bed" ADD CONSTRAINT "nye_bed_owner_guest_id_nye_guest_id_fk" FOREIGN KEY ("owner_guest_id") REFERENCES "public"."nye_guest"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nye_bed_request" ADD CONSTRAINT "nye_bed_request_bed_id_nye_bed_id_fk" FOREIGN KEY ("bed_id") REFERENCES "public"."nye_bed"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "nye_bed_request" ADD CONSTRAINT "nye_bed_request_guest_id_nye_guest_id_fk" FOREIGN KEY ("guest_id") REFERENCES "public"."nye_guest"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "nye_bed_edition_idx" ON "nye_bed" USING btree ("edition_id");