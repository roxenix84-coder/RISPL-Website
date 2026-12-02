import { NextResponse, type NextRequest } from 'next/server'
import { resolve } from './lib/redirects'
import { CANONICAL_HOST } from './lib/site'

const CANON_ORIGIN = CANONICAL_HOST // https://royalindiansandalwood.com
const CANON_HOSTNAME = new URL(CANONICAL_HOST).host

const isProduction = () => (process.env.SITE_ENV ?? 'staging') === 'production'

/** Admin, API and Next internals are never touched by address rules. */
const SKIP = /^\/(admin|api|_next)(\/|$)/
/** Files (images, fonts, icons) pass through, except the old build folders that must answer 410 (OLD-IMG, OLD-MAP). */
const isPlainFile = (p: string) => /\.[a-z0-9]+$/i.test(p) && !p.startsWith('/static/')

/**
 * 1) Staging protection (TD5): Basic Auth on everything and a noindex header. Off in production.
 * 2) Address rules (Redirect map): junk and old addresses answer 410 or 301, tidy-up, host and scheme in production.
 *    The gates 5a/5b and the runtime gone list need the database, so they run in the page layer, not here.
 *    Outside production the host is never rewritten (UAT keeps its own address); redirects stay on the same host.
 */
export function proxy(req: NextRequest) {
  const production = isProduction()

  if (!production) {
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
  }

  const url = req.nextUrl
  let res: NextResponse
  if (SKIP.test(url.pathname) || isPlainFile(url.pathname)) {
    res = NextResponse.next()
  } else {
    const host = production ? (req.headers.get('x-forwarded-host') ?? req.headers.get('host') ?? CANON_HOSTNAME) : CANON_HOSTNAME
    const scheme = production ? (req.headers.get('x-forwarded-proto') ?? 'https') : 'https'
    const a = resolve({ host, scheme, path: url.pathname, search: url.search })
    if (a.status === 301 || a.status === 302) {
      let to = a.location!
      if (!production) to = to.replace(CANON_ORIGIN, '')
      res = NextResponse.redirect(to.startsWith('http') ? to : new URL(to, req.url), a.status)
    } else if (a.status === 410) {
      res = new NextResponse('This page has been removed.', { status: 410, headers: { 'Content-Type': 'text/plain; charset=utf-8' } })
    } else {
      res = NextResponse.next()
    }
  }
  if (!production) res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}

export const config = { matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'] }
