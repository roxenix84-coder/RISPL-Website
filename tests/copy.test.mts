import { readFileSync } from 'node:fs'

const deck = JSON.parse(readFileSync('content/copy.json', 'utf8'))
let failed = 0
const ok = (c: boolean, m: string) => { if (!c) { failed++; console.log('FAIL', m) } else console.log('ok  ', m) }
const lines = deck.pages.flatMap((p: any) => p.sections.flatMap((s: any) => s.lines))
ok(lines.length === 781, `781 slots (found ${lines.length})`)
ok(new Set(lines.map((l: any) => l.id)).size === lines.length, 'every slot id is unique')
ok(lines.every((l: any) => typeof l.copy === 'string' && l.copy.length > 0), 'no empty copy')
ok(lines.every((l: any) => l.characters === l.copy.length), 'recorded lengths match')
ok(lines.every((l: any) => !l.maxCharacters || l.copy.length <= l.maxCharacters), 'no line over its limit')
ok(lines.filter((l: any) => l.onGoLiveDay === 'Shown with safe wording').every((l: any) => l.goLiveText), 'safe-wording lines all have go-live text')
ok(deck.pages.every((p: any) => p.declaredLines == null || p.declaredLines === p.sections.reduce((n: number, s: any) => n + s.lines.length, 0)), 'page line counts match the page register')
if (failed) process.exit(1)
