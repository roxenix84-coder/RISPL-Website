import config from '@payload-config'
import { readFileSync } from 'node:fs'
import { getPayload } from 'payload'

type Line = { id: string; element: string; copy: string; maxCharacters: number | null; status: string; onGoLiveDay: string; goLiveText: string | null; kind: string }
type Section = { id: string | null; name: string | null; lines: Line[] }
type Page = { id: string; name: string; sections: Section[] }

/** Loads content/copy.json into the copy-slots collection. Safe to re-run: creates missing slots, updates existing ones. */
async function main() {
  const deck = JSON.parse(readFileSync('content/copy.json', 'utf8')) as { lineCount: number; pages: Page[] }
  process.stdout.write('Importing copy deck...\n')
  const payload = await getPayload({ config })
  let created = 0, updated = 0
  const failed: string[] = []
  for (const page of deck.pages) {
    for (const sec of page.sections) {
      for (const l of sec.lines) {
        const data = {
          lineId: l.id, pageId: page.id, page: page.name, sectionId: sec.id ?? undefined, section: sec.name ?? undefined, element: l.element,
          kind: l.kind as never, copy: l.copy, maxCharacters: l.maxCharacters ?? undefined,
          status: l.status as never, onGoLiveDay: l.onGoLiveDay as never, goLiveText: l.goLiveText ?? undefined,
        }
        try {
        const found = await payload.find({ collection: 'copy-slots', where: { lineId: { equals: l.id } }, limit: 1, depth: 0 })
        if (found.totalDocs === 0) { await payload.create({ collection: 'copy-slots', data }); created++ }
        else { await payload.update({ collection: 'copy-slots', id: found.docs[0].id, data }); updated++ }
        } catch (e) { failed.push(`${l.id}: ${String(e).slice(0, 160)}`) }
      }
    }
  }
  const total = await payload.count({ collection: 'copy-slots' })
  const msg = `created ${created}, updated ${updated}, total in database ${total.totalDocs}, expected ${deck.lineCount}`
  process.stdout.write(msg + '\n')
  if (failed.length) process.stdout.write(`${failed.length} lines failed:\n${failed.slice(0, 20).join('\n')}\n`)
  process.exitCode = total.totalDocs === deck.lineCount ? 0 : 1
  await payload.destroy()
}
try {
  await main()
} catch (e) {
  process.stderr.write(String(e) + '\n')
  process.exitCode = 1
}
