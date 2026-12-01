export const CANONICAL_HOST = 'https://royalindiansandalwood.com'
export const isProduction = () => process.env.SITE_ENV === 'production'
/** Base URL used in sitemap, canonicals and structured data. UAT/staging use their own URL. */
export const siteUrl = () => (isProduction() ? CANONICAL_HOST : process.env.NEXT_PUBLIC_SITE_URL || CANONICAL_HOST)
