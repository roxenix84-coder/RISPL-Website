import * as s from '../src/lib/switches.ts'

let failed = 0
const a = (...x: string[]) => new Set(x)
const ok = (c: boolean, m: string) => {
  if (!c) { failed++; console.log('FAIL', m) } else console.log('ok  ', m)
}
ok(!s.formOn('F-01', a()), 'nothing approved: form off')
ok(s.privacyPage(a()) === 'holding', 'nothing approved: holding page')
ok(s.privacyPage(a('interim-privacy-policy')) === 'interim', 'interim policy approved')
ok(s.privacyPage(a('privacy-notice', 'interim-privacy-policy')) === 'notice', 'notice wins')
ok(!s.formOn('F-01', a('privacy-notice', 'notice-F-01', 'consent-CN-01', 'consent-CN-02')), 'missing CN-04: form off')
ok(s.formOn('F-01', a('privacy-notice', 'notice-F-01', 'consent-CN-01', 'consent-CN-02', 'consent-CN-04')), 'all approved: form on')
ok(s.formOn('F-05', a('privacy-notice', 'notice-F-05', 'consent-CN-05')), 'newsletter on')
ok(!s.bannerAndAnalyticsOn(a('consent-CN-06')), 'banner needs privacy notice')
ok(s.bannerAndAnalyticsOn(a('consent-CN-06', 'privacy-notice')), 'banner on')
ok(!s.developersPageOn(a('developers-L-04')), 'developers page needs both')
ok(s.developersPageOn(a('developers-L-04', 'developers-PA-13')), 'developers page on')
ok(s.stateStatus('KA', a()) === 'lawyer_to_confirm', 'State default: lawyer to confirm')
ok(s.stateStatus('KA', a('state-KA')) === 'lawyer_confirmed', 'State confirmed with record')
if (failed) process.exit(1)
