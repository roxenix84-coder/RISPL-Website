import config from '@payload-config'
import { getPayload } from 'payload'

const STATES = ['Karnataka', 'Maharashtra', 'Tamil Nadu', 'Kerala', 'Andhra Pradesh', 'Telangana', 'Gujarat'] as const

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL
  const password = process.env.SEED_ADMIN_PASSWORD
  if (!email || !password) throw new Error('Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD.')

  const payload = await getPayload({ config })

  const admins = await payload.find({ collection: 'users', where: { email: { equals: email } }, limit: 1 })
  if (admins.totalDocs === 0) {
    await payload.create({ collection: 'users', data: { email, password, role: 'admin' } })
    console.log('Created admin user', email)
  } else {
    console.log('Admin user exists, left as is.')
  }

  for (const state of STATES) {
    const found = await payload.find({ collection: 'state-pages', where: { state: { equals: state } }, limit: 1 })
    if (found.totalDocs === 0) {
      await payload.create({ collection: 'state-pages', data: { state, status: 'draft', facts: [] } })
      console.log('Created State page draft:', state)
    }
  }
  process.stdout.write('Seed done.\n')
  await payload.destroy()
}

try {
  await main()
} catch (e) {
  process.stderr.write(String(e) + '\n')
  process.exitCode = 1
}
