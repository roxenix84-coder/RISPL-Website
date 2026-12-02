/**
 * I1: go-live switch dry run. Records test approvals inside a database transaction, checks every
 * switch changes exactly as the rules say, then ROLLS BACK so the database is left untouched.
 * Run: npm run switches:dry-run
 */
import config from '@payload-config'
import { getPayload } from 'payload'
import * as sw from '../src/lib/switches'

const payload = await getPayload({ config })
const tx = await payload.db.beginTransaction()
const req = { transactionID: tx } as never
let failed = 0
let start = -1
const check = (c: boolean, m: string) => { if (!c) failed++; console.log(c ? 'ok  ' : 'FAIL', m) }

const approve = (itemId: string) =>
  payload.create({ collection: 'legal-approvals', req, overrideAccess: true, data: { itemId, route: 'agency', wordingHash: 'dryrun-000000000000', approvedBy: 'Dry run', approvedAt: new Date().toISOString(), evidence: 'Dry run, rolled back' } })
const state = async () => {
  const r = await payload.find({ collection: 'legal-approvals', req, overrideAccess: true, where: { withdrawn: { not_equals: true } }, limit: 1000, depth: 0, pagination: false })
  const a = new Set(r.docs.map((d) => String((d as { itemId?: string }).itemId)))
  return { a, forms: (['F-01', 'F-02', 'F-03', 'F-04', 'F-05'] as const).filter((f) => sw.formOn(f, a)), banner: sw.bannerAndAnalyticsOn(a), privacy: sw.privacyPage(a), dev: sw.developersPageOn(a) }
}

try {
  start = (await payload.count({ collection: 'legal-approvals', overrideAccess: true })).totalDocs
  let s = await state()
  const baseline = s.a.size
  console.log(`start: ${baseline} real approvals in the database`)
  check(baseline === 0 ? s.forms.length === 0 && !s.banner && !s.dev && s.privacy === 'holding' : true, 'nothing approved: forms off, banner off, privacy holding page, developers off')

  await approve('notice-F-05'); await approve('consent-CN-05'); s = await state()
  check(s.forms.length === 0, 'F-05 pieces without the privacy notice: still off')
  const priv = await approve('privacy-notice'); s = await state()
  check(s.forms.join() === 'F-05' && s.privacy === 'notice', 'privacy notice added: only F-05 on, full privacy page')

  for (const f of ['F-01', 'F-02', 'F-03', 'F-04']) await approve(`notice-${f}`)
  s = await state(); check(s.forms.join() === 'F-05', 'notices without consents: F-01..F-04 stay off')
  for (const c of ['CN-01', 'CN-02', 'CN-04']) await approve(`consent-${c}`)
  s = await state(); check(s.forms.length === 5, 'consents added: all five forms on')

  check(!s.banner, 'banner off before CN-06'); await approve('consent-CN-06'); s = await state()
  check(s.banner, 'CN-06 plus privacy notice: banner and analytics on')

  await approve('developers-L-04'); s = await state(); check(!s.dev, 'developers page: lawyer alone is not enough')
  await approve('developers-PA-13'); s = await state(); check(s.dev, 'developers page: lawyer plus Rajan: on')

  await approve('state-KA'); s = await state()
  check(sw.stateStatus('KA', s.a) === 'lawyer_confirmed' && sw.stateStatus('TN', s.a) === 'lawyer_to_confirm', 'State KA confirmed, TN still to confirm')

  await payload.update({ collection: 'legal-approvals', id: priv.id, req, overrideAccess: true, data: { withdrawn: true } })
  s = await state()
  check(s.forms.length === 0 && !s.banner && s.privacy === 'holding', 'privacy notice withdrawn: every form and the banner switch off at once')
  await approve('interim-privacy-policy'); s = await state()
  check(s.privacy === 'interim', 'interim policy approved: interim privacy page')
} finally {
  await payload.db.rollbackTransaction(tx as never)
}
const after = (await payload.count({ collection: 'legal-approvals', overrideAccess: true })).totalDocs
check(after === start, `rolled back: ${after} approvals now, ${start} at the start`)
console.log(failed ? `${failed} FAILED` : 'dry run passed')
process.exit(failed ? 1 : 0)
