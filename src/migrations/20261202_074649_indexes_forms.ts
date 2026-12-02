import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE INDEX "enquiries_kind_idx" ON "enquiries" USING btree ("kind");
  CREATE INDEX "enquiries_is_test_idx" ON "enquiries" USING btree ("is_test");
  CREATE INDEX "submissions_ip_hash_idx" ON "submissions" USING btree ("ip_hash");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "enquiries_kind_idx";
  DROP INDEX "enquiries_is_test_idx";
  DROP INDEX "submissions_ip_hash_idx";`)
}
