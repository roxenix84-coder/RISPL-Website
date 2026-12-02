// M2: go-live SEO and safety checks against a running site.
// Usage: node scripts/seo-check.mjs https://rispl-website.vercel.app uat [user:pass]
//        node scripts/seo-check.mjs https://royalindiansandalwood.com production
const [base, mode = 'uat', auth] = process.argv.slice(2)
if (!base) { console.log('Usage: node scripts/seo-check.mjs <base-url> <uat|production> [user:pass]'); process.exit(2) }
const headers = auth ? { authorization: 'Basic ' + Buffer.from(auth).toString('base64') } : {}
let failed = 0
const ok = (c, m) => { if (!c) failed++; console.log(c ? 'ok  ' : 'FAIL', m) }
const get = (p, o = {}) => fetch(base + p, { headers, redirect: 'manual', ...o })

const robots = await (await get('/robots.txt')).text()
if (mode === 'production') {
  ok(/Disallow: \/admin/.test(robots) && !/Disallow: \/\s*$/m.test(robots), 'robots: only /admin disallowed')
  ok(/Sitemap: https:\/\/royalindiansandalwood\.com\/sitemap\.xml/.test(robots), 'robots: sitemap on the canonical host')
  const sm = await (await get('/sitemap.xml')).text()
  ok(/<urlset/.test(sm) && !/vercel\.app/.test(sm) && !/\/admin/.test(sm), 'sitemap: valid, canonical host only, no admin')
  const h = await fetch('http://www.royalindiansandalwood.com/', { redirect: 'manual' })
  ok(h.status === 301 && h.headers.get('location') === 'https://royalindiansandalwood.com/', 'http://www goes to https canonical in one 301')
} else {
  ok(/Disallow: \//.test(robots), 'robots: everything disallowed on UAT')
  const r = await get('/')
  ok((r.headers.get('x-robots-tag') ?? '').includes('noindex'), 'UAT sends X-Robots-Tag noindex')
  ok(r.status === 200 || r.status === 401, 'UAT is behind a login (401) or serving (200)')
}
const home = await get('/')
const need = ['x-content-type-options', 'referrer-policy', 'x-frame-options', 'strict-transport-security']
for (const n of need) ok(home.headers.has(n) || home.status === 401, `header ${n}`)
ok((await get('/definitely-not-a-page/')).status === 404, 'unknown address returns a real 404')
ok((await get('/cart/')).status === 410, 'old shop page returns 410')
const c = await get('/CSR')
ok(c.status === 301, 'old /CSR redirects with 301')
ok((await get('/api/health/')).status === 200, 'health check ok')
ok((await get('/api/cron/retention/')).status === 401, 'cron route refuses callers without the secret')
console.log(failed ? `${failed} FAILED` : 'all checks passed')
process.exit(failed ? 1 : 0)
