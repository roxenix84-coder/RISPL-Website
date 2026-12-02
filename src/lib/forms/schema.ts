/**
 * Form definitions and server-side validation for F-01..F-05 (Stage 3 forms rule).
 * Pure functions, no I/O, so they are unit-tested. The browser is never trusted:
 * every value is trimmed, length-capped and re-checked here before anything is saved.
 */
import type { FormId } from '../switches'

export const FORM_IDS: FormId[] = ['F-01', 'F-02', 'F-03', 'F-04', 'F-05']

/** Consents each form offers. SMS (CN-03) stays hidden until DLT registration. Mirrors switches.FORM_CONSENTS (tested). */
export const CONSENTS_BY_FORM: Record<FormId, string[]> = {
  'F-01': ['CN-01', 'CN-02', 'CN-04'],
  'F-02': ['CN-01', 'CN-02', 'CN-04'],
  'F-03': ['CN-01', 'CN-02', 'CN-04'],
  'F-04': ['CN-01', 'CN-02', 'CN-04'],
  'F-05': ['CN-05'],
}

export const FORM_PATHS: Record<FormId, { form: string; received: string; label: string }> = {
  'F-01': { form: '/services/land-assessment/request/', received: '/services/land-assessment/request/received/', label: 'Land assessment request' },
  'F-02': { form: '/services/consultation/book/', received: '/services/consultation/book/received/', label: 'Consultation request' },
  'F-03': { form: '/contact/', received: '/contact/received/', label: 'Contact message' },
  'F-04': { form: '/services/training/sign-up/', received: '/services/training/sign-up/received/', label: 'Training sign-up' },
  'F-05': { form: '/journal/newsletter/', received: '/journal/newsletter/check-your-email/', label: 'Newsletter sign-up' },
}

export type FieldKind = 'text' | 'tel' | 'email' | 'number' | 'select' | 'textarea' | 'checkbox'
export type Field = {
  name: string
  label: string
  kind: FieldKind
  required?: boolean
  max?: number
  options?: string[]
  /** Shown beside the field (the "reason shown" line from the copy deck). */
  reason?: string
}

const LAND_KINDS = ['Farmland', 'Temple or trust land', 'Land around a house or farmhouse', 'Land a company owns', 'Other']
const HEARD = ['Friend or family', 'Google', 'WhatsApp', 'Our old website', 'Event', 'Other']
const WHO = ['A landowner', 'A developer or builder', 'From a temple, matha or trust', 'A farmer with large land']
const MODES = ['In person', 'Phone', 'Video']
const TOPICS = ['Planting on my land', 'A project or trust', 'Training', 'Selling my wood', 'Products']

const person: Field[] = [
  { name: 'name', label: 'Your name', kind: 'text', required: true, max: 120, reason: 'So we know whom to ask for.' },
  { name: 'phone', label: 'Phone (required unless you give an email)', kind: 'tel', max: 20, reason: 'Give your own number. Add the country code if it is outside India.' },
  { name: 'email', label: 'Email (optional if you give a phone)', kind: 'email', max: 254 },
]

export const FIELDS: Record<FormId, Field[]> = {
  'F-01': [
    { name: 'state', label: 'State where the land is', kind: 'text', required: true, max: 60, reason: "So we know which State's rules apply." },
    { name: 'district', label: 'District', kind: 'text', required: true, max: 80 },
    { name: 'acres', label: 'Size of the land', kind: 'number', required: true },
    { name: 'acresUnit', label: 'Unit', kind: 'select', required: true, options: ['acres', 'hectares'] },
    { name: 'landKind', label: 'Kind of land', kind: 'select', required: true, options: LAND_KINDS },
    { name: 'water', label: 'Water source (optional)', kind: 'select', options: ['Borewell', 'Canal', 'Rain-fed only', 'Not sure'] },
    { name: 'currentUse', label: 'How the land is used now (optional)', kind: 'text', max: 200 },
    { name: 'decides', label: 'Who will decide (optional)', kind: 'select', options: ['Me', 'My family', 'A board or committee', 'A company'] },
    ...person,
    { name: 'howHeard', label: 'How did you hear about us? (optional)', kind: 'select', options: HEARD },
    { name: 'message', label: 'Anything else we should know? (optional)', kind: 'textarea', max: 1000 },
  ],
  'F-02': [
    { name: 'who', label: 'I am', kind: 'select', required: true, options: WHO },
    { name: 'topic', label: 'What would you like to talk about?', kind: 'text', required: true, max: 200 },
    { name: 'times', label: 'Days and times that suit you', kind: 'text', required: true, max: 200 },
    { name: 'mode', label: 'How would you like to meet?', kind: 'select', required: true, options: MODES },
    ...person,
  ],
  'F-03': [
    { name: 'topic', label: 'What is it about?', kind: 'select', required: true, options: TOPICS },
    { name: 'message', label: 'Your message', kind: 'textarea', required: true, max: 2000 },
    ...person,
  ],
  'F-04': [
    { name: 'programme', label: 'Programme', kind: 'text', max: 80 },
    { name: 'name', label: 'Your name', kind: 'text', required: true, max: 120 },
    { name: 'phone', label: 'Phone (required unless you give an email)', kind: 'tel', max: 20 },
    { name: 'email', label: 'Email (optional if you give a phone)', kind: 'email', max: 254 },
    { name: 'district', label: 'Town or district', kind: 'text', required: true, max: 80 },
    { name: 'ageConfirmed', label: 'I am 18 or older', kind: 'checkbox', required: true },
  ],
  'F-05': [{ name: 'email', label: 'Your email', kind: 'email', required: true, max: 254 }],
}

export type Values = Record<string, string>
export type Result = { ok: true; values: Values; consents: string[] } | { ok: false; errors: Record<string, string>; values: Values; consents: string[] }

const clean = (s: unknown, max: number) =>
  String(s ?? '')
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .trim()
    .slice(0, max)

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/
/** Digits with an optional leading +, spaces, dashes and brackets allowed; 7 to 15 digits. */
export function normalisePhone(raw: string): string | null {
  const t = raw.trim()
  if (!/^\+?[\d\s\-()]+$/.test(t)) return null
  const digits = t.replace(/\D/g, '')
  if (digits.length < 7 || digits.length > 15) return null
  return (t.startsWith('+') ? '+' : '') + digits
}

/** Hectares to acres, one decimal. */
export const toAcres = (n: number, unit: string) => Math.round((unit === 'hectares' ? n * 2.47105 : n) * 10) / 10

export function validate(form: FormId, input: Record<string, unknown>): Result {
  const values: Values = {}
  const errors: Record<string, string> = {}
  for (const f of FIELDS[form]) {
    const v = clean(input[f.name], f.max ?? 100)
    values[f.name] = f.kind === 'checkbox' ? (v ? 'yes' : '') : v
    if (f.required && !values[f.name]) errors[f.name] = 'This is needed.'
    if (v && f.kind === 'select' && f.options && !f.options.includes(v)) errors[f.name] = 'Choose one of the options.'
  }
  if (values.email && !EMAIL_RE.test(values.email)) errors.email = 'This does not look like an email address.'
  if (values.phone) {
    const p = normalisePhone(values.phone)
    if (!p) errors.phone = 'This does not look like a phone number.'
    else values.phone = p
  }
  if (form !== 'F-05' && !values.phone && !values.email) errors.phone = 'Give a phone number or an email so we can reply.'
  if (form === 'F-01' && values.acres) {
    const n = Number(values.acres)
    if (!Number.isFinite(n) || n <= 0 || n > 1_000_000) errors.acres = 'Give a number above zero.'
  }
  if (form === 'F-04' && !values.ageConfirmed) errors.ageConfirmed = 'You must be 18 or older to sign up yourself.'

  // Consents: only boxes this form offers count. All start unticked; one is enough for a request.
  const offered = CONSENTS_BY_FORM[form]
  const posted = [input.consent].flat().filter(Boolean).map(String)
  const consents = offered.filter((c) => posted.includes(c))
  if (form === 'F-05') {
    if (!consents.includes('CN-05')) errors.consent = 'Tick the box to subscribe.'
  } else if (consents.length === 0) {
    errors.consent = 'Tick at least one way we may contact you.'
  } else {
    // A channel needs the contact detail it uses.
    if ((consents.includes('CN-01') || consents.includes('CN-02')) && !values.phone) errors.consent = 'Phone and WhatsApp need a phone number.'
    if (consents.includes('CN-04') && !values.email) errors.consent = 'Email needs an email address.'
  }
  return Object.keys(errors).length ? { ok: false, errors, values, consents } : { ok: true, values, consents }
}

/** F-01 qualification (success measure S1): 10+ acres, or a temple, trust or company holder. */
export function qualify(form: FormId, v: Values): 'yes' | 'no' | 'unknown' {
  if (form === 'F-01') {
    const acres = toAcres(Number(v.acres), v.acresUnit)
    if (acres >= 10 || v.landKind === 'Temple or trust land' || v.landKind === 'Land a company owns') return 'yes'
    return 'no'
  }
  if (form === 'F-02') return v.who === 'From a temple, matha or trust' || v.who === 'A developer or builder' ? 'yes' : 'unknown'
  return 'unknown'
}

/** Size bucket for the staff alert: never the exact figure and no personal data. */
export function sizeBucket(form: FormId, v: Values): string | undefined {
  if (form !== 'F-01') return undefined
  const a = toAcres(Number(v.acres), v.acresUnit)
  return a >= 10 ? '10+ acres' : 'under 10 acres'
}
