import config from '@payload-config'
import { readFileSync } from 'node:fs'
import { getPayload } from 'payload'

type Line = { id: string; element: string; copy: string; maxCharacters: number | null; status: string; onGoLiveDay: string; goLiveText: string | null; kind: string }
type Section = { id: string | null; name: string | null; lines: Line[] }
type Page = { id: string; name: string; sections: Section[] }

/**
 * Loads content/copy.json into the copy-slots collection. Safe to re-run: creates missing slots and
 * updates only the ones whose wording or status differs from the deck. Never deletes.
 */
async function main() {
  const deck = JSON.parse(readFileSync('content/copy.json', 'utf8')) as { lineCount: number; pages: Page[] }
  process.stdout.write('Importing copy deck...\n')
  const payload = await getPayload({ config })

  const existing = await payload.find({ collection: 'copy-slots', limit: 2000, pagination: false, depth: 0 })
  const byLine = new Map(existing.docs.map((d) => [String((d as unknown as { lineId: string }).lineId), d as unknown as Record<string, unknown> & { id: number | string }]))
  process.stdout.write(`Already in database: ${byLine.size}\n`)

  let created = 0, updated = 0, unchanged = 0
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
          const cur = byLine.get(l.id)
          if (!cur) { await payload.create({ collection: 'copy-slots', data }); created++ }
          else if (cur.copy !== l.copy || cur.status !== l.status || cur.onGoLiveDay !== l.onGoLiveDay || (cur.goLiveText ?? null) !== (l.goLiveText ?? null)) {
            await payload.update({ collection: 'copy-slots', id: cur.id, data }); updated++
          } else unchanged++
        } catch (e) { failed.push(`${l.id}: ${String(e).slice(0, 160)}`) }
        if ((created + updated) % 25 === 0 && created + updated > 0) process.stdout.write(`  ...${created} created, ${updated} updated\n`)
      }
    }
  }
  const total = await payload.count({ collection: 'copy-slots' })
  process.stdout.write(`created ${created}, updated ${updated}, unchanged ${unchanged}, total in database ${total.totalDocs}, expected ${deck.lineCount}\n`)
  if (failed.length) process.stdout.write(`${failed.length} lines failed:\n${failed.slice(0, 20).join('\n')}\n`)
  process.exitCode = total.totalDocs === deck.lineCount && failed.length === 0 ? 0 : 1
  await payload.destroy()
}
try {
  await main()
} catch (e) {
  process.stderr.write(String(e) + '\n')
  process.exitCode = 1
}
