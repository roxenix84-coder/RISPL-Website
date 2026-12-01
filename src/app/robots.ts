import type { MetadataRoute } from 'next'
import { isProduction, siteUrl } from '@/lib/site'

/** Production: only /admin is disallowed. UAT and staging: everything is disallowed. */
export default function robots(): MetadataRoute.Robots {
  if (!isProduction()) return { rules: [{ userAgent: '*', disallow: '/' }] }
  return { rules: [{ userAgent: '*', allow: '/', disallow: '/admin' }], sitemap: `${siteUrl()}/sitemap.xml`, host: siteUrl() }
}
