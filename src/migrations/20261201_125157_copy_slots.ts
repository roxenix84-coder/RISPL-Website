import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_copy_slots_kind" AS ENUM('copy', 'legal', 'client-owned', 'template', 'fact-row', 'state-summary', 'in-short', 'state-sources', 'media', 'fact-note');
  CREATE TYPE "public"."enum_copy_slots_status" AS ENUM('Final draft (agency)', 'Draft: RISPL to check', 'Lawyer to approve', 'RISPL to supply', 'Pattern, filled per item', 'Media to come');
  CREATE TYPE "public"."enum_copy_slots_on_go_live_day" AS ENUM('Shown as written', 'Shown with safe wording', 'Hidden');
  CREATE TABLE "copy_slots" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"line_id" varchar NOT NULL,
  	"page_id" varchar NOT NULL,
  	"page" varchar NOT NULL,
  	"section_id" varchar NOT NULL,
  	"section" varchar NOT NULL,
  	"element" varchar NOT NULL,
  	"kind" "enum_copy_slots_kind" NOT NULL,
  	"copy" varchar NOT NULL,
  	"characters" numeric,
  	"max_characters" numeric,
  	"status" "enum_copy_slots_status" NOT NULL,
  	"on_go_live_day" "enum_copy_slots_on_go_live_day" NOT NULL,
  	"go_live_text" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "copy_slots_id" integer;
  CREATE UNIQUE INDEX "copy_slots_line_id_idx" ON "copy_slots" USING btree ("line_id");
  CREATE INDEX "copy_slots_page_id_idx" ON "copy_slots" USING btree ("page_id");
  CREATE INDEX "copy_slots_status_idx" ON "copy_slots" USING btree ("status");
  CREATE INDEX "copy_slots_updated_at_idx" ON "copy_slots" USING btree ("updated_at");
  CREATE INDEX "copy_slots_created_at_idx" ON "copy_slots" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_copy_slots_fk" FOREIGN KEY ("copy_slots_id") REFERENCES "public"."copy_slots"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_copy_slots_id_idx" ON "payload_locked_documents_rels" USING btree ("copy_slots_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "copy_slots" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "copy_slots" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_copy_slots_fk";
  
  DROP INDEX "payload_locked_documents_rels_copy_slots_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "copy_slots_id";
  DROP TYPE "public"."enum_copy_slots_kind";
  DROP TYPE "public"."enum_copy_slots_status";
  DROP TYPE "public"."enum_copy_slots_on_go_live_day";`)
}
