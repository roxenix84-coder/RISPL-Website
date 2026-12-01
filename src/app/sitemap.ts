import type { MetadataRoute } from 'next'
import { getCMS } from '@/lib/data'
import { isProduction, siteUrl } from '@/lib/site'

export const dynamic = 'force-dynamic'

/** Lists only published pages. Empty outside production so nothing leaks from UAT. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!isProduction()) return []
  const base = siteUrl()
  const out: MetadataRoute.Sitemap = [{ url: `${base}/`, changeFrequency: 'weekly', priority: 1 }]
  try {
    const payload = await getCMS()
    const [articles, plantations] = await Promise.all([
      payload.find({ collection: 'articles', where: { status: { equals: 'published' } }, limit: 1000, depth: 0, pagination: false }),
      payload.find({ collection: 'plantations', where: { status: { equals: 'published' } }, limit: 1000, depth: 0, pagination: false }),
    ])
    for (const d of articles.docs) out.push({ url: `${base}/journal/${(d as { slug?: string }).slug}`, lastModified: d.updatedAt })
    for (const d of plantations.docs) out.push({ url: `${base}/plantations/${(d as { slug?: string }).slug}`, lastModified: d.updatedAt })
  } catch {
    // Database unreachable: serve the home page only rather than fail.
  }
  return out
}
