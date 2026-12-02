import { safeParams, EVENTS } from '../src/lib/analytics-events.ts'
let failed = 0
const ok = (c: boolean, m: string) => { if (!c) { failed++; console.log('FAIL', m) } else console.log('ok  ', m) }
ok(JSON.stringify(safeParams('generate_lead', { form: 'F-01' })) === '{"form":"F-01"}', 'lead event passes with the form id')
ok(safeParams('generate_lead', { form: 'F-01', email: 'a@b.co' }) === null, 'extra parameter blocks the event')
ok(safeParams('generate_lead', { form: 'a@b.co' }) === null, 'email-like value blocked')
ok(safeParams('contact_click', { method: '+919876543210' }) === null, 'phone-like value blocked')
ok(safeParams('made_up') === null, 'unknown event blocked')
ok(safeParams('newsletter_confirmed') !== null, 'event with no parameters passes')
ok(Object.keys(EVENTS).length === 6, 'six events in total')
if (failed) process.exit(1)
