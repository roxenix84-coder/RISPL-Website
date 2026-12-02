import { resolve } from '../src/lib/redirects.ts'

let failed = 0
const ok = (c: boolean, m: string) => { if (!c) { failed++; console.log('FAIL', m) } else console.log('ok  ', m) }
const C = 'royalindiansandalwood.com'
const at = (path: string, o: { host?: string; scheme?: string; search?: string } = {}, g = {}) =>
  resolve({ host: o.host ?? C, scheme: o.scheme ?? 'https', path, search: o.search ?? '' }, g)

// rule 1: junk patterns beat everything, including the home row
ok(at('/', { search: '?c=f1e9r6r2e8t768338' }).status === 410, 'PR-04a /?c=... is 410, not home')
ok(at('/shops/precluding/s1t9e4n0c1h5916353').status === 410, 'PR-04b')
ok(at('/', { search: '?spanned/192981219376' }).status === 410, 'PR-04c')
ok(at('/nonsuited/s0c8o3r5z7o4n9e0r9a267').status === 410, 'PR-04d')
ok(at('/accomplished/laidly/193621593342').status === 410, 'PR-04e')
// rule 2: old addresses, case-insensitive, with or without slash
ok(at('/SandalwoodPlantation').location === `https://${C}/services/planting/`, '/SandalwoodPlantation -> planting')
ok(at('/CSR/').location === `https://${C}/who-we-work-with/temples-and-trusts/`, '/CSR/ matches')
ok(at('/csr').status === 301 && at('/Csr').status === 301, 'case variants match')
ok(at('/cart').status === 410 && at('/dashboard/user/wishlist').status === 410, 'shop and account pages are 410')
ok(at('/handcraft').status === 410, '/handcraft is 410')
// rule 3
ok(at('/product/anything').status === 410, 'unmapped product is 410, never a shop dump')
ok(at('/plantations/old-one', {}, { gone: new Set(['/plantations/old-one']) }).status === 410, 'gone list answers 410')
ok(at('/products').status === 404, 'pending Sandaura rows never guess a destination')
// rule 5 and tidy-up
ok(at('/services/').status === 200, 'register page is 200')
ok(at('/services/', { search: '?utm_source=brochure' }).status === 200, 'tracking parameters do not change the answer')
ok(at('/').status === 200, 'home is 200')
ok(at('/Services/Planting').location === `https://${C}/services/planting/`, 'case and slash tidied in one 301')
ok(at('/services/planting/index.html').location === `https://${C}/services/planting/`, 'index file folded')
ok(at('/sandalwood-law/karnataka/', {}, { stateHasPage: () => true }).status === 200, 'State with a page is 200')
const a5 = at('/sandalwood-law/goa/', {}, { stateHasPage: () => false })
ok(a5.status === 302 && a5.location === '/sandalwood-law/#other-states', '5a: State without a page is a 302 to the notice')
const b5 = at('/who-we-work-with/developers/', {}, { developersPageOn: () => false })
ok(b5.status === 302 && b5.location === '/who-we-work-with/', '5b: developers page is 302 while SW-9 is off')
ok(at('/who-we-work-with/developers/', {}, { developersPageOn: () => true }).status === 200, '5b: developers page is 200 when SW-9 is on')
// rule 6
ok(at('/no-such-page/').status === 404, 'unknown address is 404')
// rule 0: host and scheme
const h = at('/about', { host: `www.${C}`, scheme: 'http' })
ok(h.status === 301 && h.location === `https://${C}/about/`, 'one hop: http://www.../about -> https://canonical/about/')
ok(at('/services/', { scheme: 'http' }).location === `https://${C}/services/`, 'http page goes to https in one 301')
ok(at('/cart', { host: `www.${C}`, scheme: 'http' }).status === 410, '410 answered on the host that was asked')
ok(at('/', { host: 'royalsandalwoodfarming.com' }).location === `https://${C}/`, 'old domain home goes home')
const od = (path: string) => at(path, { host: 'royalsandalwoodfarming.com' })
ok(od('/about-us.php').location === `https://${C}/about/` && od('/about-us.php').status === 301, 'old domain About goes to /about/')
ok(od('/faq.php').location === `https://${C}/how-it-works/questions/`, 'old domain FAQ goes to the new questions page')
ok(od('/Contact.php').location === `https://${C}/contact/`, 'old domain matches any letter case')
ok(od('/refund-policy.php').status === 410 && od('/cookie-policy.php').status === 410, 'old domain retired policies are 410')
ok(od('/anything-else.php').status === 404, 'old domain unmapped pages are 404, not guessed')
if (failed) process.exit(1)
