import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'

import { Users } from './collections/Users'
import { LegalApprovals } from './collections/LegalApprovals'
import { Enquiries } from './collections/Enquiries'
import { Submissions } from './collections/Submissions'
import { StatePages } from './collections/StatePages'
import { Plantations } from './collections/Plantations'
import { Articles } from './collections/Articles'
import { CopySlots } from './collections/CopySlots'
import { assertGates } from './lib/gates'

assertGates()

if (!process.env.PAYLOAD_SECRET && process.env.NEXT_PHASE !== 'phase-production-build') {
  throw new Error('PAYLOAD_SECRET is required.')
}

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: { baseDir: path.resolve(dirname) },
  },
  collections: [Users, LegalApprovals, Enquiries, Submissions, StatePages, Plantations, Articles, CopySlots],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: { outputFile: path.resolve(dirname, 'payload-types.ts') },
  db: postgresAdapter({
    pool: { connectionString: process.env.DATABASE_URL || '', max: 10 },
    migrationDir: path.resolve(dirname, 'migrations'),
    push: process.env.DB_PUSH === 'true',
  }),
  sharp,
})
