import { withPayload } from '@payloadcms/next/withPayload'

const isProd = process.env.SITE_ENV === 'production'

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: process.env.VERCEL ? undefined : 'standalone',
  poweredByHeader: false,
  // Our address rules (proxy) own trailing slashes and case, so Next must not redirect first.
  trailingSlash: true,
  skipTrailingSlashRedirect: true,
  async headers() {
    const base = [
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
      { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
    ]
    if (isProd) base.push({ key: 'Strict-Transport-Security', value: 'max-age=31536000; includeSubDomains' })
    return [{ source: '/:path*', headers: base }]
  },
}

export default withPayload(nextConfig, { devBundleServerPackages: false })
