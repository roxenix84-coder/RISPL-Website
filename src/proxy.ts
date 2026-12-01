import { NextResponse, type NextRequest } from 'next/server'

/**
 * Staging protection (TD5): Basic Auth on everything and a noindex header.
 * Off in production, where the CDN and robots rules apply instead.
 */
export function proxy(req: NextRequest) {
  if ((process.env.SITE_ENV ?? 'staging') === 'production') return NextResponse.next()

  const user = process.env.STAGING_USER
  const pass = process.env.STAGING_PASS
  if (user && pass) {
    const header = req.headers.get('authorization') ?? ''
    const [scheme, encoded] = header.split(' ')
    const [u, p] = scheme === 'Basic' && encoded ? atob(encoded).split(':') : []
    if (u !== user || p !== pass) {
      return new NextResponse('Authentication required', {
        status: 401,
        headers: { 'WWW-Authenticate': 'Basic realm="RISPL staging"' },
      })
    }
  }
  const res = NextResponse.next()
  res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }
