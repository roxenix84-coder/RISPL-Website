import { getApprovedItems } from '../data'
import * as sw from '../switches'
import type { FormId } from '../switches'
import { isProduction } from '../site'
import { getCMS } from '../data'
import { renderForm, renderMessage, renderReceived, renderReview } from './html'
import { FORM_PATHS, validate, type Values } from './schema'
import { confirmSubscription, recordSpam, saveEnquiry, sendConfirmLink } from './submit'
import { hashValues, ipHash, newReference, sign, verify } from './token'

const HTML = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }
const html = (body: string, status = 200) => new Response(body, { status, headers: HTML })
const see = (path: string) => new Response(null, { status: 303, headers: { location: path, 'cache-control': 'no-store' } })
const REVIEW_MS = 30 * 60 * 1000
const CONFIRM_MS = 7 * 24 * 3600 * 1000

/** SW-2 decides whether a form is drawn. UAT and staging show every form so it can be tested before approvals exist. */
async function formOpen(form: FormId) {
  if (!isProduction()) return true
  try {
    return sw.formOn(form, await getApprovedItems())
  } catch {
    return false // fail closed
  }
}

const withheld = () => html(renderMessage('This form is not open yet', 'Please contact us on WhatsApp or by phone.'), 200)

const clientIp = (req: Request) => (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown'

/** Reject a cross-site POST: Origin, when sent, must match this host. */
function sameOrigin(req: Request) {
  const o = req.headers.get('origin')
  if (!o) return true
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host')
  try {
    return new URL(o).host === host
  } catch {
    return false
  }
}

const toObject = (fd: FormData) => {
  const o: Record<string, unknown> = {}
  for (const [k, v] of fd.entries()) {
    if (typeof v !== 'string') continue
    o[k] = k === 'consent' ? [...((o[k] as string[]) ?? []), v] : v
  }
  return o
}

export const formGet = (form: FormId) => async (req: Request) => {
  if (!(await formOpen(form))) return withheld()
  const q = new URL(req.url).searchParams.get('programme')
  return html(renderForm(form, q ? { programme: q.slice(0, 80) } : {}))
}

export const formPost = (form: FormId) => async (req: Request) => {
  if (!sameOrigin(req)) return html(renderMessage('Not allowed', 'This request did not come from our website.'), 403)
  if (!(await formOpen(form))) return withheld()
  let input: Record<string, unknown>
  try {
    input = toObject(await req.formData())
  } catch {
    return html(renderMessage('Something went wrong', 'Please go back and try again.'), 400)
  }
  const step = String(input.step ?? 'review')
  const ip = ipHash(clientIp(req))
  const received = FORM_PATHS[form].received

  // Honeypot: look like success, keep nothing but a spam trace.
  if (input.website) {
    await recordSpam(newReference(), ip).catch(() => {})
    return see(`${received}?ref=${newReference()}`)
  }

  const r = validate(form, input)

  if (step === 'edit') return html(renderForm(form, r.values, {}, r.consents))
  if (!r.ok) return html(renderForm(form, r.values, r.errors, r.consents), 422)
  const hash = hashValues(r.values, r.consents)

  if (form === 'F-05') {
    // Double opt-in: no row is written until the link is clicked.
    const t = sign('confirm-newsletter', form, hash, CONFIRM_MS)
    const base = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin
    const url = `${base}/journal/newsletter/confirm/?e=${encodeURIComponent(r.values.email)}&t=${encodeURIComponent(t)}`
    try {
      await sendConfirmLink(r.values.email, url)
    } catch {
      return html(renderMessage('We could not send the email', 'Please try again in a few minutes, or contact us.'), 502)
    }
    return see(received)
  }

  if (step === 'review') return html(renderReview(form, r.values, r.consents, sign('review', form, hash, REVIEW_MS)))

  // step === 'confirm'
  const claim = verify(String(input.token ?? ''), 'review', form, hash)
  if (!claim) return html(renderForm(form, r.values, {}, r.consents, 'Your check has expired or the answers changed. Please check your answers again.'), 409)
  const res = await saveEnquiry(form, r.values as Values, r.consents, claim.id, ip)
  if (res.status === 'limited') return html(renderMessage('Too many requests', 'Please try again tomorrow, or contact us on WhatsApp or by phone.'), 429)
  if (res.status === 'replayed') return html(renderMessage('Already sent', 'This request was already sent. Nothing more is needed.'), 409)
  return see(`${received}?ref=${res.reference}`)
}

export const receivedGet = (form: FormId) => async (req: Request) => {
  const ref = new URL(req.url).searchParams.get('ref')
  const ok = ref && /^RS-[A-Z2-9]{8}$/.test(ref) ? ref : null
  let sentAt: string | null = null
  if (ok && form !== 'F-05') {
    try {
      const p = await getCMS()
      const f = await p.find({ collection: 'enquiries', where: { reference: { equals: ok } }, limit: 1, depth: 0, overrideAccess: true })
      const d = f.docs[0] as { createdAt?: string } | undefined
      if (d?.createdAt) sentAt = new Date(d.createdAt).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'medium', timeStyle: 'short' }) + ' IST'
    } catch {}
  }
  return html(renderReceived(form, ok, sentAt))
}

/** Newsletter confirmation link. */
export async function newsletterConfirm(req: Request) {
  const u = new URL(req.url)
  const email = (u.searchParams.get('e') ?? '').trim()
  const t = u.searchParams.get('t') ?? ''
  const bad = () => html(renderMessage('This link is not valid', 'It may have expired. You can subscribe again from the newsletter page.'), 400)
  if (!email || !t) return bad()
  const claim = verify(t, 'confirm-newsletter', 'F-05', hashValues({ email }, ['CN-05']))
  if (!claim) return bad()
  const res = await confirmSubscription(email, claim.id, ipHash(clientIp(req)))
  if (res.status === 'limited') return html(renderMessage('Too many requests', 'Please try again later.'), 429)
  return see('/journal/newsletter/confirmed/') // a repeated click lands here too: it is already done
}

export const confirmedGet = async () => html(renderMessage("You're subscribed", 'The next article will reach you by email. You can unsubscribe from any email we send.'))
