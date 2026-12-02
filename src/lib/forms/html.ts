/**
 * Plain, unstyled, server-rendered form pages. They work without JavaScript and give Girish
 * something real to test on UAT before the design exists. The design pass replaces the markup,
 * not the logic: validation, tokens and saving all live in the other files.
 */
import { FIELDS, FORM_PATHS, CONSENTS_BY_FORM, type Field, type Values } from './schema'
import type { FormId } from '../switches'

export const esc = (s: unknown) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const CONSENT_LABEL: Record<string, string> = {
  'CN-01': 'Phone call',
  'CN-02': 'WhatsApp',
  'CN-04': 'Email',
  'CN-05': 'Send me the RISPL Journal newsletter by email.',
}

const page = (title: string, body: string) =>
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title></head><body><main style="max-width:40rem;margin:2rem auto;padding:0 1rem;font-family:system-ui,sans-serif;line-height:1.5">${body}</main></body></html>`

const control = (f: Field, v: string, err?: string) => {
  const id = `f-${f.name}`
  const d = err ? ` aria-invalid="true" aria-describedby="${id}-err"` : ''
  const req = f.required ? ' required' : ''
  let input: string
  if (f.kind === 'select')
    input = `<select id="${id}" name="${f.name}"${req}${d}><option value="">Choose</option>${(f.options ?? []).map((o) => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`
  else if (f.kind === 'textarea') input = `<textarea id="${id}" name="${f.name}" rows="5"${req}${d}>${esc(v)}</textarea>`
  else if (f.kind === 'checkbox') input = `<input id="${id}" type="checkbox" name="${f.name}" value="yes"${v ? ' checked' : ''}${req}${d}>`
  else {
    const t = f.kind === 'number' ? 'number" step="any" min="0' : f.kind
    input = `<input id="${id}" type="${t}" name="${f.name}" value="${esc(v)}"${req}${d}${f.kind === 'tel' ? ' autocomplete="tel"' : ''}>`
  }
  const label = `<label for="${id}">${esc(f.label)}${f.required ? ' (required)' : ''}</label>`
  const hint = f.reason ? `<div><small>${esc(f.reason)}</small></div>` : ''
  const e = err ? `<div id="${id}-err" role="alert"><strong>${esc(err)}</strong></div>` : ''
  return f.kind === 'checkbox'
    ? `<p>${input} ${label}${hint}${e}</p>`
    : `<p>${label}<br>${input}${hint}${e}</p>`
}

const consentBlock = (form: FormId, ticked: string[], err?: string) =>
  `<fieldset><legend>${form === 'F-05' ? 'Newsletter' : 'How may we contact you? Tick all you are happy with.'}</legend>${CONSENTS_BY_FORM[form]
    .map((c) => `<p><label><input type="checkbox" name="consent" value="${c}"${ticked.includes(c) ? ' checked' : ''}> ${esc(CONSENT_LABEL[c])}</label></p>`)
    .join('')}${err ? `<div role="alert"><strong>${esc(err)}</strong></div>` : ''}<p><small>We contact you only in the ways you tick. You can stop any of them later.</small></p></fieldset>`

const honeypot = `<div style="position:absolute;left:-9999px" aria-hidden="true"><label>Leave this empty <input name="website" tabindex="-1" autocomplete="off"></label></div>`

export function renderForm(form: FormId, values: Values = {}, errors: Record<string, string> = {}, consents: string[] = [], notice?: string) {
  const list = Object.entries(errors)
  const summary = list.length
    ? `<div role="alert"><p><strong>Please check these answers.</strong></p><ul>${list.map(([k, m]) => `<li>${esc(m)}</li>`).join('')}</ul></div>`
    : ''
  const note = notice ? `<p role="status">${esc(notice)}</p>` : ''
  const fields = FIELDS[form]
    .map((f) => (f.name === 'programme' ? `<input type="hidden" name="programme" value="${esc(values.programme)}">` : control(f, values[f.name] ?? '', errors[f.name])))
    .join('')
  const submit = form === 'F-05' ? 'Subscribe' : 'Check my answers'
  return page(
    `${FORM_PATHS[form].label} — RISPL (UAT test form)`,
    `<h1>${esc(FORM_PATHS[form].label)}</h1>${note}${summary}<form method="post" action="${FORM_PATHS[form].form}" novalidate><input type="hidden" name="step" value="${form === 'F-05' ? 'confirm' : 'review'}">${fields}${consentBlock(form, consents, errors.consent)}${honeypot}<p><button type="submit">${submit}</button></p></form>`,
  )
}

export function renderReview(form: FormId, values: Values, consents: string[], token: string) {
  const rows = FIELDS[form]
    .filter((f) => values[f.name])
    .map((f) => `<tr><th scope="row" style="text-align:left;padding-right:1rem">${esc(f.label)}</th><td>${esc(values[f.name])}</td></tr>`)
    .join('')
  const hidden = [
    ...Object.entries(values).map(([k, v]) => `<input type="hidden" name="${esc(k)}" value="${esc(v)}">`),
    ...consents.map((c) => `<input type="hidden" name="consent" value="${esc(c)}">`),
    `<input type="hidden" name="token" value="${esc(token)}">`,
  ].join('')
  const action = FORM_PATHS[form].form
  return page(
    `Check your answers — RISPL`,
    `<h1>Check your answers</h1><table>${rows}<tr><th scope="row" style="text-align:left;padding-right:1rem">We may contact you by</th><td>${consents.map((c) => esc(CONSENT_LABEL[c])).join(', ')}</td></tr></table>
<form method="post" action="${action}" style="display:inline"><input type="hidden" name="step" value="confirm">${hidden}<button type="submit">Send request</button></form>
<form method="post" action="${action}" style="display:inline"><input type="hidden" name="step" value="edit">${hidden}<button type="submit">Change</button></form>
<p><small>Nothing is paid on this website.</small></p>`,
  )
}

export function renderReceived(form: FormId, ref: string | null, sentAt: string | null) {
  const line = ref ? `<p>Reference: <strong>${esc(ref)}</strong>${sentAt ? `. Sent on ${esc(sentAt)}` : ''}. Please mention this if you contact us about it.</p>` : ''
  const body =
    form === 'F-05'
      ? `<h1>Check your email</h1><p>If the address is right, we have sent a link. Click it within 7 days to confirm your subscription.</p>`
      : `<h1>We've received your request</h1><p>Someone from our team will contact you within one working day, in the ways you ticked.</p>${line}`
  return page('Request received — RISPL', body)
}

export const renderMessage = (title: string, text: string) => page(`${title} — RISPL`, `<h1>${esc(title)}</h1><p>${esc(text)}</p>`)
