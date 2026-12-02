import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

/**
 * Review token: signed with the server secret, bound to the exact values shown on the review step,
 * valid for 30 minutes. One save per token is enforced by the unique `submissions.reviewToken` row.
 * Also used for the newsletter confirmation link (7 days) with a different purpose string.
 */
const secret = () => {
  const s = process.env.PAYLOAD_SECRET
  if (!s) throw new Error('PAYLOAD_SECRET is not set.')
  return s
}
const b64 = (b: Buffer) => b.toString('base64url')
export const hashValues = (values: Record<string, string>, consents: string[]) =>
  createHash('sha256')
    .update(JSON.stringify([Object.keys(values).sort().map((k) => [k, values[k]]), [...consents].sort()]))
    .digest('hex')

type Claims = { p: string; f: string; h: string; exp: number; id: string }

export function sign(purpose: string, form: string, hash: string, ttlMs: number, now = Date.now(), key = secret()): string {
  const claims: Claims = { p: purpose, f: form, h: hash, exp: now + ttlMs, id: b64(randomBytes(12)) }
  const body = b64(Buffer.from(JSON.stringify(claims)))
  return `${body}.${b64(createHmac('sha256', key).update(body).digest())}`
}

export function verify(token: string, purpose: string, form: string, hash: string, now = Date.now(), key = secret()): { id: string } | null {
  const [body, sig] = String(token ?? '').split('.')
  if (!body || !sig) return null
  const want = createHmac('sha256', key).update(body).digest()
  let got: Buffer
  try {
    got = Buffer.from(sig, 'base64url')
  } catch {
    return null
  }
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null
  let c: Claims
  try {
    c = JSON.parse(Buffer.from(body, 'base64url').toString())
  } catch {
    return null
  }
  if (c.p !== purpose || c.f !== form || c.h !== hash || c.exp < now) return null
  return { id: c.id }
}

/** Opaque reference shown to the visitor: random, unrelated to the row id, no look-alike characters. */
export function newReference(): string {
  const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const b = randomBytes(8)
  return 'RS-' + Array.from(b, (x) => A[x % A.length]).join('')
}

/** Daily-keyed hash of the address: the key changes each day, so rows cannot be linked across days. */
export function ipHash(ip: string, now = new Date()): string {
  const day = now.toISOString().slice(0, 10)
  const key = createHmac('sha256', secret()).update(day).digest()
  return createHmac('sha256', key).update(ip).digest('hex').slice(0, 32)
}
