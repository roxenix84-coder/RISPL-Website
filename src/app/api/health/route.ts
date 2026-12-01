import { NextResponse } from 'next/server'
import { getCMS } from '@/lib/data'

export const dynamic = 'force-dynamic'

/** Liveness plus database check. No secrets, no error detail in the response. */
export async function GET() {
  const base = { env: process.env.SITE_ENV ?? 'staging', time: new Date().toISOString() }
  try {
    const payload = await getCMS()
    await payload.count({ collection: 'users', overrideAccess: true })
    return NextResponse.json({ status: 'ok', app: 'up', db: 'up', ...base })
  } catch {
    return NextResponse.json({ status: 'degraded', app: 'up', db: 'down', ...base }, { status: 503 })
  }
}
