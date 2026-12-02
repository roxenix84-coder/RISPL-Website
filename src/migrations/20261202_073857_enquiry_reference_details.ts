import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "enquiries" ADD COLUMN "reference" varchar;
  ALTER TABLE "enquiries" ADD COLUMN "details" jsonb;
  CREATE UNIQUE INDEX "enquiries_reference_idx" ON "enquiries" USING btree ("reference");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "enquiries_reference_idx";
  ALTER TABLE "enquiries" DROP COLUMN "reference";
  ALTER TABLE "enquiries" DROP COLUMN "details";`)
}
