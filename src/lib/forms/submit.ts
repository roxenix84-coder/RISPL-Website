import { getCMS } from '../data'
import { sendAlert, sendMail, addSubscriber } from '../mail/sender'
import type { FormId } from '../switches'
import { qualify, sizeBucket, toAcres, type Values } from './schema'
import { newReference } from './token'

export const WORDING_VERSION = process.env.CONSENT_WORDING_VERSION || 'uat-draft-1'
export const NOTICE_VERSION = process.env.CONSENT_NOTICE_VERSION || 'uat-draft-1'
const DAY = 24 * 3600 * 1000
const DAILY_LIMIT = 20

export type SaveResult = { status: 'saved'; reference: string } | { status: 'replayed' } | { status: 'limited' }

const consentRows = (consents: string[], via: string, now: Date) =>
  consents.map((channel) => ({ channel: channel as 'CN-01' | 'CN-02' | 'CN-03' | 'CN-04' | 'CN-05' | 'CN-06', wordingVersion: WORDING_VERSION, noticeVersion: NOTICE_VERSION, givenAt: now.toISOString(), givenVia: via }))

/** Spam rows leave a trace (spam=true) and nothing else: no enquiry, no alert. */
export async function recordSpam(tokenId: string, ipHash: string) {
  const payload = await getCMS()
  await payload.create({ collection: 'submissions', overrideAccess: true, data: { reviewToken: tokenId, ipHash, spam: true, expiresAt: new Date(Date.now() + DAY).toISOString() } })
}

export async function saveEnquiry(form: FormId, values: Values, consents: string[], tokenId: string, ipHash: string, via = 'form tick'): Promise<SaveResult> {
  const payload = await getCMS()
  const now = new Date()
  // rate limit per daily-keyed hash
  const recent = await payload.count({ collection: 'submissions', overrideAccess: true, where: { and: [{ ipHash: { equals: ipHash } }, { createdAt: { greater_than: new Date(now.getTime() - DAY).toISOString() } }] } })
  if (recent.totalDocs >= DAILY_LIMIT) return { status: 'limited' }
  // one save per token: the unique reviewToken row is the lock
  try {
    await payload.create({ collection: 'submissions', overrideAccess: true, data: { reviewToken: tokenId, ipHash, spam: false, expiresAt: new Date(now.getTime() + DAY).toISOString() } })
  } catch {
    return { status: 'replayed' }
  }
  const reference = newReference()
  const details: Record<string, string> = {}
  for (const k of ['water', 'currentUse', 'decides', 'who', 'times', 'mode', 'programme', 'ageConfirmed', 'acresUnit']) if (values[k]) details[k] = values[k]
  await payload.create({
    collection: 'enquiries',
    overrideAccess: true,
    data: {
      kind: form,
      reference,
      name: values.name,
      phone: values.phone || undefined,
      email: values.email || undefined,
      state: values.state || undefined,
      district: values.district || undefined,
      acres: form === 'F-01' ? toAcres(Number(values.acres), values.acresUnit) : undefined,
      landKind: values.landKind || undefined,
      topic: values.topic || undefined,
      message: values.message || undefined,
      howHeard: values.howHeard || undefined,
      qualified: qualify(form, values),
      isTest: process.env.SITE_ENV !== 'production',
      details,
      consents: consentRows(consents, via, now),
    },
  })
  // Staff alert: kind, State and size only. A failed alert never loses the enquiry.
  const to = process.env.ALERT_EMAIL
  if (to) await sendAlert(to, { kind: form, state: values.state, size: sizeBucket(form, values) }).catch(() => console.error('[forms] staff alert failed'))
  return { status: 'saved', reference }
}

/** Newsletter double opt-in, step 1: mail the link. Nothing is stored for an unconfirmed address. */
export async function sendConfirmLink(email: string, url: string) {
  await sendMail(email, 'Confirm your RISPL Journal subscription', `<p>Click to confirm your subscription to the RISPL Journal newsletter. The link works for 7 days.</p><p><a href="${url}">Confirm my subscription</a></p><p>If you did not ask for this, ignore this message and nothing will happen.</p>`)
}

/** Step 2: link clicked. Record CN-05 and add to the Sender group. */
export async function confirmSubscription(email: string, tokenId: string, ipHash: string): Promise<SaveResult> {
  const res = await saveEnquiry('F-05', { email }, ['CN-05'], tokenId, ipHash, 'form tick, confirmed by email link')
  if (res.status !== 'saved') return res
  const group = process.env.SENDER_GROUP_ID
  await addSubscriber(email, group ? [group] : []).catch(() => console.error('[forms] sender subscribe failed'))
  return res
}
