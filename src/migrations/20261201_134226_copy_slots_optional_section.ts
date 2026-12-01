import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "copy_slots" ALTER COLUMN "section_id" DROP NOT NULL;
  ALTER TABLE "copy_slots" ALTER COLUMN "section" DROP NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "copy_slots" ALTER COLUMN "section_id" SET NOT NULL;
  ALTER TABLE "copy_slots" ALTER COLUMN "section" SET NOT NULL;`)
}
