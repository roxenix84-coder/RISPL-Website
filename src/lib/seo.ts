import { CANONICAL_HOST, siteUrl } from './site'

export const organizationJsonLd = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'Royal Indian Sandalwood Pvt Ltd',
  url: CANONICAL_HOST,
})

export const canonical = (path: string) => `${siteUrl()}${path.startsWith('/') ? path : `/${path}`}`

export const articleJsonLd = (a: { title: string; slug: string; updatedAt?: string; publishedAt?: string }) => ({
  '@context': 'https://schema.org',
  '@type': 'Article',
  headline: a.title,
  mainEntityOfPage: canonical(`/journal/${a.slug}`),
  datePublished: a.publishedAt,
  dateModified: a.updatedAt,
  publisher: { '@type': 'Organization', name: 'Royal Indian Sandalwood Pvt Ltd' },
})
