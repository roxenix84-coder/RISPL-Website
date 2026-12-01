/**
 * Go-live switches computed from recorded approvals (Internal Book C, section 04).
 * Pure functions: pass the set of currently approved (non-withdrawn) item ids.
 * SW-0 lives in gates.ts. SW-6..SW-9 come in a later phase.
 */
export type Approved = ReadonlySet<string>

export type FormId = 'F-01' | 'F-02' | 'F-03' | 'F-04' | 'F-05'

/** Which consents each form shows. SMS (CN-03) is hidden until DLT, so it is not required here. */
export const FORM_CONSENTS: Record<FormId, string[]> = {
  'F-01': ['CN-01', 'CN-02', 'CN-04'],
  'F-02': ['CN-01', 'CN-02', 'CN-04'],
  'F-03': ['CN-01', 'CN-02', 'CN-04'],
  'F-04': ['CN-01', 'CN-02', 'CN-04'],
  'F-05': ['CN-05'],
}

const PRIVACY = 'privacy-notice'

/** SW-2: a form is drawn only if its own notice, every consent it shows and the privacy notice are approved. */
export function formOn(form: FormId, approved: Approved): boolean {
  return (
    approved.has(PRIVACY) &&
    approved.has(`notice-${form}`) &&
    FORM_CONSENTS[form].every((c) => approved.has(`consent-${c}`))
  )
}

/** SW-3: cookie banner and analytics need CN-06 and the privacy notice. */
export function bannerAndAnalyticsOn(approved: Approved): boolean {
  return approved.has('consent-CN-06') && approved.has(PRIVACY)
}

/** SW-4: /privacy/ shows the full notice, else the owner-approved interim policy, else the holding page. */
export function privacyPage(approved: Approved): 'notice' | 'interim' | 'holding' {
  if (approved.has(PRIVACY)) return 'notice'
  if (approved.has('interim-privacy-policy')) return 'interim'
  return 'holding'
}

/** SW-5: a State's status per item from its SW-1 record. */
export function stateStatus(stateCode: string, approved: Approved): 'lawyer_confirmed' | 'lawyer_to_confirm' {
  return approved.has(`state-${stateCode}`) ? 'lawyer_confirmed' : 'lawyer_to_confirm'
}

/** SW-9: developers page needs both the lawyer (L-04) and Rajan (PA-13) in writing. */
export function developersPageOn(approved: Approved): boolean {
  return approved.has('developers-L-04') && approved.has('developers-PA-13')
}
