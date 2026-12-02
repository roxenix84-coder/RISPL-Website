import { getCMS } from '../data'

/**
 * Daily retention job (H4). Submissions are short-lived (24 hours): the row only exists for the
 * double-save lock, the spam flag and the rate limit. Enquiries are kept; staff delete on a recorded request.
 */
export async function purgeExpiredSubmissions(now = new Date()) {
  const payload = await getCMS()
  const res = await payload.delete({ collection: 'submissions', overrideAccess: true, where: { expiresAt: { less_than: now.toISOString() } } })
  return { deleted: res.docs.length, errors: res.errors.length }
}

/** Go-live clean-up (I1): remove every test enquiry. Never runs from the cron route. */
export async function purgeTestEnquiries() {
  const payload = await getCMS()
  const res = await payload.delete({ collection: 'enquiries', overrideAccess: true, where: { isTest: { equals: true } } })
  return { deleted: res.docs.length, errors: res.errors.length }
}
