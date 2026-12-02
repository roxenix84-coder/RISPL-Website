import data from '../../content/redirects.json' with { type: 'json' }

/**
 * Old-address and routing rules, in the fixed order of the address map (Architecture Data Workbook, Redirect map).
 * Pure function: no database, no framework. The proxy calls it; tests call it directly.
 *
 * Order: 1 junk patterns, 2 exact old addresses, 3 gone list and Sandaura moves, 4 tidy-up (index file, case,
 * trailing slash), 5 pages in the register (with the two gates 5a and 5b), 6 unknown -> 404.
 * Rule 0 (host and scheme) wraps all of them: a 410 or 404 is answered where it was asked; anything else
 * becomes one 301 to https://<canonical host> + final path + query.
 */

export type Gates = {
  /** Does this State (e.g. "karnataka") have a live page? Rule 5a. */
  stateHasPage?: (state: string) => boolean
  /** Is the developers page switched on (SW-9)? Rule 5b. */
  developersPageOn?: () => boolean
  /** Paths unpublished at runtime (consented plantations, past programmes). Rule 3. Lower-case, no trailing slash. */
  gone?: ReadonlySet<string>
  /** Does a dynamic page exist (plantation slug, article slug, ...)? Default: yes for any well-formed slug. */
  dynamicExists?: (pageId: string, params: Record<string, string>) => boolean
}

export type Answer = { status: 200 | 301 | 302 | 404 | 410; location?: string; rule: string }

const CANON = data.canonicalHost
const SLUG = '[a-z0-9]+(?:-[a-z0-9]+)*'
const TRACKING = /^(utm_[a-z]+|gclid|fbclid|msclkid|mc_cid|mc_eid)$/

const junk = data.junkPatterns.map((j) => ({ id: j.id, re: new RegExp(j.regex) }))
const exact = new Map<string, (typeof data.exact)[number]>()
for (const e of data.exact) exact.set(e.from, e)

type Page = { id: string; re: RegExp; keys: string[]; dynamic: boolean }
const pages: Page[] = data.register.map((p) => {
  const keys: string[] = []
  const src = p.pattern
    .replace(/[.*+?^$()|[\]\\]/g, '\\$&')
    .replace(/\{([a-z-]+)\}/g, (_m, k: string) => (keys.push(k), `(${SLUG})`))
  return { id: p.id, re: new RegExp(`^${src}$`), keys, dynamic: p.dynamic }
})

const trimSlash = (p: string) => (p.length > 1 ? p.replace(/\/+$/, '') : p)
const withSlash = (p: string) => (p.endsWith('/') ? p : `${p}/`)

/** Query string without tracking parameters (PR-01b). Returns '' or '?a=b'. */
function cleanQuery(search: string) {
  const sp = new URLSearchParams(search)
  for (const k of [...sp.keys()]) if (TRACKING.test(k.toLowerCase())) sp.delete(k)
  const s = sp.toString()
  return s ? `?${s}` : ''
}

function resolvePath(path: string, search: string, gates: Gates): Answer {
  const lowerFull = (path + search).toLowerCase()
  const lowerPath = path.toLowerCase()
  const key = trimSlash(lowerPath)

  // 1. junk patterns, on path + query, with or without trailing slash
  for (const j of junk) if (j.re.test(lowerFull)) return { status: 410, rule: j.id }
  // old build files
  if (/^\/static\/js\/.+\.map$/.test(lowerPath)) return { status: 410, rule: 'OLD-MAP' }
  if (/^\/static\/media\/.+\.(jpg|jpeg|png|webp)$/.test(lowerPath)) return { status: 410, rule: 'OLD-IMG' }
  if (new RegExp(data.oldSiteFiles.booklet.from).test(lowerPath)) return { status: 301, location: data.oldSiteFiles.booklet.to, rule: 'OLD-BOOKLET' }

  // 2. exact old addresses
  const row = exact.get(key)
  // A row whose destination is the same address (e.g. /services -> /services/) is a page, not a move: fall through.
  const samePage = row?.to ? trimSlash(row.to.toLowerCase()) === key : false
  if (row && !samePage) {
    if (row.status === 410) return { status: 410, rule: row.rule }
    if (row.to) return { status: 301, location: row.to, rule: row.rule }
    return { status: 404, rule: 'PENDING-EXTERNAL' } // Sandaura URL not yet supplied (D-06): never guess
  }

  // 3. gone list, then Sandaura product and category pages (one to one, unmapped -> 410)
  if (gates.gone?.has(key)) return { status: 410, rule: 'PR-07' }
  if (/^\/(product|category)\/[^/]+$/.test(key)) return { status: 410, rule: 'PR-02' }

  // 4. tidy-up: index file, case, trailing slash. Only for addresses that are pages once tidied.
  let tidy = lowerPath.replace(/\/index\.(html?|php)$/, '/')
  tidy = withSlash(tidy)

  // 5. pages in the register (exact)
  for (const p of pages) {
    const m = p.re.exec(tidy)
    if (!m) continue
    const params = Object.fromEntries(p.keys.map((k, i) => [k, m[i + 1]]))
    if (p.id === 'P-041' && gates.stateHasPage && !gates.stateHasPage(params.state)) {
      return { status: 302, location: '/sandalwood-law/#other-states', rule: '5a' }
    }
    if (p.id === 'P-032' && gates.developersPageOn && !gates.developersPageOn()) {
      return { status: 302, location: '/who-we-work-with/', rule: '5b' }
    }
    if (p.dynamic && gates.dynamicExists && !gates.dynamicExists(p.id, params)) break
    if (tidy !== path) return { status: 301, location: tidy, rule: 'PR-01' }
    return { status: 200, rule: '5' }
  }

  // 6. unknown
  return { status: 404, rule: 'PR-05' }
}

export function resolve(input: { host: string; scheme: string; path: string; search?: string }, gates: Gates = {}): Answer {
  const host = input.host.toLowerCase().replace(/:\d+$/, '')
  const search = input.search ?? ''
  const q = cleanQuery(search)

  // Other domain RISPL used to own: each old page goes to its new equivalent; retired policy pages are gone (410); anything else is a 404, never guessed.
  const other = (data.otherDomains as Record<string, Record<string, string>>)[host.replace(/^www\./, '')]
  if (other) {
    const dest = other[trimSlash(input.path.toLowerCase())]
    if (dest === '410') return { status: 410, rule: 'PR-06-gone' }
    return dest ? { status: 301, location: `https://${CANON}${dest}`, rule: 'PR-06' } : { status: 404, rule: 'PR-06-OPEN' }
  }

  const a = resolvePath(input.path, search, gates)
  if (a.status === 410 || a.status === 404 || a.status === 302) return a

  const onCanon = host === CANON && input.scheme === 'https'
  if (a.status === 200) {
    if (onCanon) return a
    return { status: 301, location: `https://${CANON}${withSlash(input.path.toLowerCase().replace(/\/index\.(html?|php)$/, '/'))}${q}`, rule: 'PR-01-host' }
  }
  const path = a.location!.startsWith('http') ? a.location! : `https://${CANON}${a.location}`
  return { status: 301, location: path + (a.location!.startsWith('http') ? '' : q), rule: a.rule }
}
