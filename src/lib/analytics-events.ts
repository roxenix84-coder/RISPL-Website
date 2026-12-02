/**
 * L3: the only analytics events the site sends. No personal data ever: parameter names and values are
 * whitelisted, and nothing typed into a form is passed. gtag exists only after the visitor accepted
 * analytics (see components/Analytics.tsx), so calling track() before consent does nothing.
 */
export const EVENTS = {
  /** Key event: an enquiry was sent. `form` is the form id only. */
  generate_lead: ['form'],
  form_start: ['form'],
  form_review: ['form'],
  /** Visitor chose to talk to a person: method is whatsapp, call or email. */
  contact_click: ['method'],
  newsletter_confirmed: [],
  state_page_view: ['state'],
} as const satisfies Record<string, readonly string[]>

export type EventName = keyof typeof EVENTS
const VALUE_OK = /^[A-Za-z0-9 _.\-]{1,40}$/

/** Returns the safe parameters, or null when the event or any parameter is not allowed. Pure, so it is tested. */
export function safeParams(name: string, params: Record<string, string> = {}): Record<string, string> | null {
  const allowed = (EVENTS as Record<string, readonly string[]>)[name]
  if (!allowed) return null
  const out: Record<string, string> = {}
  for (const [k, v] of Object.entries(params)) {
    if (!allowed.includes(k) || !VALUE_OK.test(v) || v.includes('@')) return null
    out[k] = v
  }
  return out
}

export function track(name: EventName, params: Record<string, string> = {}) {
  const p = safeParams(name, params)
  const g = typeof window !== 'undefined' ? (window as unknown as { gtag?: (...a: unknown[]) => void }).gtag : undefined
  if (p && g) g('event', name, p)
}
