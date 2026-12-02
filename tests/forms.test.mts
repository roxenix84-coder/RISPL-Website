import * as s from '../src/lib/switches.ts'
import { validate, CONSENTS_BY_FORM, qualify, sizeBucket, normalisePhone, toAcres } from '../src/lib/forms/schema.ts'
import { sign, verify, hashValues, newReference, ipHash } from '../src/lib/forms/token.ts'

let failed = 0
const ok = (c: boolean, m: string) => { if (!c) { failed++; console.log('FAIL', m) } else console.log('ok  ', m) }
process.env.PAYLOAD_SECRET = 'test-secret-test-secret-test-secret'

ok(JSON.stringify(CONSENTS_BY_FORM) === JSON.stringify(s.FORM_CONSENTS), 'consent map matches the switches module')

const f1 = { name: 'Asha', phone: '+91 98765 43210', state: 'Karnataka', district: 'Mysuru', acres: '12', acresUnit: 'acres', landKind: 'Farmland', consent: ['CN-01'] }
const r1 = validate('F-01', f1)
ok(r1.ok && r1.values.phone === '+919876543210', 'F-01 valid, phone normalised')
ok(r1.ok && qualify('F-01', r1.values) === 'yes', 'F-01 12 acres qualifies')
ok(r1.ok && sizeBucket('F-01', r1.values) === '10+ acres', 'size bucket not exact figure')
const small = validate('F-01', { ...f1, acres: '2' })
ok(small.ok && qualify('F-01', small.values) === 'no' && sizeBucket('F-01', small.values) === 'under 10 acres', 'F-01 2 acres not qualified')
ok(toAcres(4, 'hectares') === 9.9, 'hectares convert to acres')
const trust = validate('F-01', { ...f1, acres: '1', landKind: 'Temple or trust land' })
ok(trust.ok && qualify('F-01', trust.values) === 'yes', 'trust land qualifies at any size')

ok(!validate('F-01', { ...f1, consent: [] }).ok, 'no consent ticked is refused')
ok(!validate('F-01', { ...f1, consent: ['CN-03'] }).ok, 'SMS tick (hidden) is ignored, so refused')
ok(!validate('F-01', { ...f1, phone: '', consent: ['CN-01'] }).ok, 'no phone and no email is refused')
ok(!validate('F-01', { ...f1, email: 'a@b.co', phone: '', consent: ['CN-02'] }).ok, 'WhatsApp consent needs a phone')
ok(validate('F-01', { ...f1, email: 'a@b.co', phone: '', consent: ['CN-04'] }).ok, 'email consent with email only is fine')
ok(!validate('F-01', { ...f1, email: 'nope' }).ok, 'bad email refused')
ok(!validate('F-01', { ...f1, acres: '-3' }).ok, 'negative acres refused')
ok(!validate('F-01', { ...f1, landKind: 'Moon' }).ok, 'option not in list refused')
ok(!validate('F-01', { ...f1, name: '' }).ok, 'missing name refused')
ok(validate('F-01', { ...f1, name: 'A'.repeat(500) }).values.name.length === 120, 'long values are capped')
ok(normalisePhone('abc') === null && normalisePhone('12345') === null, 'junk phones refused')

ok(!validate('F-04', { name: 'B', phone: '9876543210', district: 'X', consent: ['CN-01'] }).ok, 'F-04 needs the 18+ box')
ok(validate('F-04', { name: 'B', phone: '9876543210', district: 'X', ageConfirmed: 'yes', consent: ['CN-01'] }).ok, 'F-04 valid')
ok(validate('F-05', { email: 'a@b.co', consent: ['CN-05'] }).ok, 'F-05 valid')
ok(!validate('F-05', { email: 'a@b.co' }).ok, 'F-05 needs the box')
ok(!validate('F-03', { topic: 'Training', message: '', name: 'C', phone: '9876543210', consent: ['CN-01'] }).ok, 'F-03 needs a message')
ok(validate('F-02', { who: 'A landowner', topic: 'Cost', times: 'Mon', mode: 'Phone', name: 'D', phone: '9876543210', consent: ['CN-01'] }).ok, 'F-02 valid')

// tokens
const h = hashValues({ a: '1', b: '2' }, ['CN-01'])
const t = sign('review', 'F-01', h, 1000, 10_000)
ok(verify(t, 'review', 'F-01', h, 10_500)?.id !== undefined, 'token verifies')
ok(verify(t, 'review', 'F-01', h, 12_000) === null, 'token expires')
ok(verify(t, 'review', 'F-02', h, 10_500) === null, 'token is bound to the form')
ok(verify(t, 'confirm-newsletter', 'F-01', h, 10_500) === null, 'token is bound to its purpose')
ok(verify(t, 'review', 'F-01', hashValues({ a: '1', b: '3' }, ['CN-01']), 10_500) === null, 'changed answers invalidate the token')
ok(verify(t.slice(0, -2) + 'xx', 'review', 'F-01', h, 10_500) === null, 'tampered signature refused')
ok(verify('garbage', 'review', 'F-01', h) === null, 'garbage refused')
ok(/^RS-[A-Z2-9]{8}$/.test(newReference()) && newReference() !== newReference(), 'reference is opaque and random')
ok(ipHash('1.2.3.4', new Date('2026-12-02')) !== ipHash('1.2.3.4', new Date('2026-12-03')), 'ip hash changes daily')
ok(!ipHash('1.2.3.4').includes('1.2.3.4'), 'ip hash hides the address')

if (failed) { console.log(failed + ' failed'); process.exit(1) }
