CREATE TABLE "help_item" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"name" text NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"picked_offer_id" uuid,
	"booking_id" uuid
);
--> statement-breakpoint
CREATE TABLE "help_offer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"help_item_id" uuid,
	"member_id" uuid NOT NULL,
	"item_id" uuid,
	"how" text NOT NULL,
	"note" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "help_request" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"requester_id" uuid NOT NULL,
	"title" text NOT NULL,
	"description" text,
	"starts_on" date NOT NULL,
	"ends_on" date,
	"place" text,
	"people_needed" integer,
	"people_when" text,
	"people_tasks" text,
	"status" text DEFAULT 'open' NOT NULL,
	"closed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "help_item" ADD CONSTRAINT "help_item_request_id_help_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."help_request"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_item" ADD CONSTRAINT "help_item_booking_id_booking_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."booking"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_offer" ADD CONSTRAINT "help_offer_request_id_help_request_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."help_request"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_offer" ADD CONSTRAINT "help_offer_help_item_id_help_item_id_fk" FOREIGN KEY ("help_item_id") REFERENCES "public"."help_item"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_offer" ADD CONSTRAINT "help_offer_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_offer" ADD CONSTRAINT "help_offer_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_request" ADD CONSTRAINT "help_request_requester_id_member_id_fk" FOREIGN KEY ("requester_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "help_offer_item_member_idx" ON "help_offer" USING btree ("help_item_id","member_id") WHERE help_item_id is not null;--> statement-breakpoint
CREATE UNIQUE INDEX "help_offer_hands_member_idx" ON "help_offer" USING btree ("request_id","member_id") WHERE help_item_id is null;--> statement-breakpoint
CREATE INDEX "help_request_status_idx" ON "help_request" USING btree ("status","starts_on");