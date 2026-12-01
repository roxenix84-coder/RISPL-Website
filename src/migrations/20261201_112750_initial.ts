import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_role" AS ENUM('editor', 'reviewer', 'legal', 'admin');
  CREATE TYPE "public"."enum_legal_approvals_route" AS ENUM('lawyer', 'rispl', 'owner', 'agency');
  CREATE TYPE "public"."enum_enquiries_consents_channel" AS ENUM('CN-01', 'CN-02', 'CN-03', 'CN-04', 'CN-05', 'CN-06');
  CREATE TYPE "public"."enum_enquiries_kind" AS ENUM('F-01', 'F-02', 'F-03', 'F-04', 'F-05');
  CREATE TYPE "public"."enum_enquiries_qualified" AS ENUM('yes', 'no', 'unknown');
  CREATE TYPE "public"."enum_state_pages_state" AS ENUM('Karnataka', 'Maharashtra', 'Tamil Nadu', 'Kerala', 'Andhra Pradesh', 'Telangana', 'Gujarat');
  CREATE TYPE "public"."enum_state_pages_status" AS ENUM('draft', 'in_review', 'lawyer_to_confirm', 'lawyer_confirmed', 'withdrawn');
  CREATE TYPE "public"."enum_plantations_consent_status" AS ENUM('draft', 'consent_pending', 'consented', 'published', 'consent_withdrawn', 'removed');
  CREATE TYPE "public"."enum_articles_kind" AS ENUM('article', 'guide');
  CREATE TYPE "public"."enum_articles_status" AS ENUM('draft', 'in_review', 'published', 'corrected');
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"role" "enum_users_role" DEFAULT 'editor' NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"reset_password_requested_at" timestamp(3) with time zone,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "legal_approvals" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"item_id" varchar NOT NULL,
  	"route" "enum_legal_approvals_route" NOT NULL,
  	"wording_hash" varchar NOT NULL,
  	"approved_by" varchar NOT NULL,
  	"approved_at" timestamp(3) with time zone NOT NULL,
  	"evidence" varchar NOT NULL,
  	"withdrawn" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "enquiries_consents" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"channel" "enum_enquiries_consents_channel" NOT NULL,
  	"wording_version" varchar NOT NULL,
  	"notice_version" varchar NOT NULL,
  	"given_at" timestamp(3) with time zone NOT NULL,
  	"given_via" varchar,
  	"withdrawn_at" timestamp(3) with time zone,
  	"withdrawn_route" varchar,
  	"withdrawn_recorded_by" varchar
  );
  
  CREATE TABLE "enquiries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_enquiries_kind" NOT NULL,
  	"name" varchar,
  	"phone" varchar,
  	"email" varchar,
  	"state" varchar,
  	"district" varchar,
  	"acres" numeric,
  	"land_kind" varchar,
  	"topic" varchar,
  	"message" varchar,
  	"how_heard" varchar,
  	"entered_by" varchar,
  	"qualified" "enum_enquiries_qualified" DEFAULT 'unknown',
  	"is_test" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "submissions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"review_token" varchar NOT NULL,
  	"ip_hash" varchar,
  	"spam" boolean DEFAULT false,
  	"expires_at" timestamp(3) with time zone NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "state_pages_facts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"our_reading" varchar NOT NULL,
  	"source_title" varchar NOT NULL,
  	"source_url" varchar,
  	"date_read" timestamp(3) with time zone NOT NULL,
  	"source_date" timestamp(3) with time zone
  );
  
  CREATE TABLE "state_pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"state" "enum_state_pages_state" NOT NULL,
  	"status" "enum_state_pages_status" DEFAULT 'draft' NOT NULL,
  	"in_short" jsonb,
  	"review_by" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "plantations_photos" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"caption" varchar NOT NULL,
  	"taken_on" timestamp(3) with time zone NOT NULL,
  	"alt_text" varchar NOT NULL
  );
  
  CREATE TABLE "plantations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"state" varchar NOT NULL,
  	"year_planted" numeric NOT NULL,
  	"district" varchar,
  	"area_acres" numeric,
  	"land_kind" varchar,
  	"client_kind" varchar,
  	"what_we_did" varchar,
  	"trees_note" varchar,
  	"status_note" varchar,
  	"story" varchar,
  	"consent_status" "enum_plantations_consent_status" DEFAULT 'draft' NOT NULL,
  	"consent_evidence" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "articles_sources" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"url" varchar,
  	"year" numeric
  );
  
  CREATE TABLE "articles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"kind" "enum_articles_kind" DEFAULT 'article' NOT NULL,
  	"topic" varchar NOT NULL,
  	"author" varchar NOT NULL,
  	"summary" varchar NOT NULL,
  	"body" jsonb,
  	"contains_claim" boolean DEFAULT false,
  	"claims_reviewed_by" varchar,
  	"status" "enum_articles_status" DEFAULT 'draft' NOT NULL,
  	"published_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"legal_approvals_id" integer,
  	"enquiries_id" integer,
  	"submissions_id" integer,
  	"state_pages_id" integer,
  	"plantations_id" integer,
  	"articles_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "enquiries_consents" ADD CONSTRAINT "enquiries_consents_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."enquiries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "state_pages_facts" ADD CONSTRAINT "state_pages_facts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."state_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "plantations_photos" ADD CONSTRAINT "plantations_photos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."plantations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "articles_sources" ADD CONSTRAINT "articles_sources_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_legal_approvals_fk" FOREIGN KEY ("legal_approvals_id") REFERENCES "public"."legal_approvals"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_enquiries_fk" FOREIGN KEY ("enquiries_id") REFERENCES "public"."enquiries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_submissions_fk" FOREIGN KEY ("submissions_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_state_pages_fk" FOREIGN KEY ("state_pages_id") REFERENCES "public"."state_pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_plantations_fk" FOREIGN KEY ("plantations_id") REFERENCES "public"."plantations"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_articles_fk" FOREIGN KEY ("articles_id") REFERENCES "public"."articles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE UNIQUE INDEX "legal_approvals_item_id_idx" ON "legal_approvals" USING btree ("item_id");
  CREATE INDEX "legal_approvals_updated_at_idx" ON "legal_approvals" USING btree ("updated_at");
  CREATE INDEX "legal_approvals_created_at_idx" ON "legal_approvals" USING btree ("created_at");
  CREATE INDEX "enquiries_consents_order_idx" ON "enquiries_consents" USING btree ("_order");
  CREATE INDEX "enquiries_consents_parent_id_idx" ON "enquiries_consents" USING btree ("_parent_id");
  CREATE INDEX "enquiries_updated_at_idx" ON "enquiries" USING btree ("updated_at");
  CREATE INDEX "enquiries_created_at_idx" ON "enquiries" USING btree ("created_at");
  CREATE UNIQUE INDEX "submissions_review_token_idx" ON "submissions" USING btree ("review_token");
  CREATE INDEX "submissions_expires_at_idx" ON "submissions" USING btree ("expires_at");
  CREATE INDEX "submissions_updated_at_idx" ON "submissions" USING btree ("updated_at");
  CREATE INDEX "submissions_created_at_idx" ON "submissions" USING btree ("created_at");
  CREATE INDEX "state_pages_facts_order_idx" ON "state_pages_facts" USING btree ("_order");
  CREATE INDEX "state_pages_facts_parent_id_idx" ON "state_pages_facts" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "state_pages_state_idx" ON "state_pages" USING btree ("state");
  CREATE INDEX "state_pages_updated_at_idx" ON "state_pages" USING btree ("updated_at");
  CREATE INDEX "state_pages_created_at_idx" ON "state_pages" USING btree ("created_at");
  CREATE INDEX "plantations_photos_order_idx" ON "plantations_photos" USING btree ("_order");
  CREATE INDEX "plantations_photos_parent_id_idx" ON "plantations_photos" USING btree ("_parent_id");
  CREATE INDEX "plantations_updated_at_idx" ON "plantations" USING btree ("updated_at");
  CREATE INDEX "plantations_created_at_idx" ON "plantations" USING btree ("created_at");
  CREATE INDEX "articles_sources_order_idx" ON "articles_sources" USING btree ("_order");
  CREATE INDEX "articles_sources_parent_id_idx" ON "articles_sources" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "articles_slug_idx" ON "articles" USING btree ("slug");
  CREATE INDEX "articles_updated_at_idx" ON "articles" USING btree ("updated_at");
  CREATE INDEX "articles_created_at_idx" ON "articles" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_legal_approvals_id_idx" ON "payload_locked_documents_rels" USING btree ("legal_approvals_id");
  CREATE INDEX "payload_locked_documents_rels_enquiries_id_idx" ON "payload_locked_documents_rels" USING btree ("enquiries_id");
  CREATE INDEX "payload_locked_documents_rels_submissions_id_idx" ON "payload_locked_documents_rels" USING btree ("submissions_id");
  CREATE INDEX "payload_locked_documents_rels_state_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("state_pages_id");
  CREATE INDEX "payload_locked_documents_rels_plantations_id_idx" ON "payload_locked_documents_rels" USING btree ("plantations_id");
  CREATE INDEX "payload_locked_documents_rels_articles_id_idx" ON "payload_locked_documents_rels" USING btree ("articles_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "legal_approvals" CASCADE;
  DROP TABLE "enquiries_consents" CASCADE;
  DROP TABLE "enquiries" CASCADE;
  DROP TABLE "submissions" CASCADE;
  DROP TABLE "state_pages_facts" CASCADE;
  DROP TABLE "state_pages" CASCADE;
  DROP TABLE "plantations_photos" CASCADE;
  DROP TABLE "plantations" CASCADE;
  DROP TABLE "articles_sources" CASCADE;
  DROP TABLE "articles" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_legal_approvals_route";
  DROP TYPE "public"."enum_enquiries_consents_channel";
  DROP TYPE "public"."enum_enquiries_kind";
  DROP TYPE "public"."enum_enquiries_qualified";
  DROP TYPE "public"."enum_state_pages_state";
  DROP TYPE "public"."enum_state_pages_status";
  DROP TYPE "public"."enum_plantations_consent_status";
  DROP TYPE "public"."enum_articles_kind";
  DROP TYPE "public"."enum_articles_status";`)
}
