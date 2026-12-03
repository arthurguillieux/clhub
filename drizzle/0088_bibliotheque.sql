CREATE TABLE "shelf_entry" (
	"reco_id" uuid NOT NULL,
	"member_id" uuid NOT NULL,
	"status" text,
	"finished_on" date,
	"rating" smallint,
	"owned" boolean DEFAULT false NOT NULL,
	"item_id" uuid,
	"discreet" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "shelf_entry_reco_id_member_id_pk" PRIMARY KEY("reco_id","member_id")
);
--> statement-breakpoint
ALTER TABLE "reco" ADD COLUMN "isbn" text;--> statement-breakpoint
ALTER TABLE "shelf_entry" ADD CONSTRAINT "shelf_entry_reco_id_reco_id_fk" FOREIGN KEY ("reco_id") REFERENCES "public"."reco"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shelf_entry" ADD CONSTRAINT "shelf_entry_member_id_member_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."member"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "shelf_entry" ADD CONSTRAINT "shelf_entry_item_id_item_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."item"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "shelf_entry_member_idx" ON "shelf_entry" USING btree ("member_id");--> statement-breakpoint
CREATE INDEX "reco_isbn_idx" ON "reco" USING btree ("isbn");