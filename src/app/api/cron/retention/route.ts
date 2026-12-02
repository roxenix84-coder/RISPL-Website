import { purgeExpiredSubmissions } from '@/lib/jobs/retention'

export const dynamic = 'force-dynamic'

/** Vercel Cron calls this daily with `Authorization: Bearer $CRON_SECRET`. Anything else gets 401. */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || req.headers.get('authorization') !== `Bearer ${secret}`) return new Response('Unauthorized', { status: 401 })
  const r = await purgeExpiredSubmissions()
  return Response.json({ ok: r.errors === 0, ...r })
}
