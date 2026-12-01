import React from 'react'
import Analytics from '@/components/Analytics'
import { getSwitches } from '@/lib/data'

export const dynamic = 'force-dynamic'

export const metadata = {
  title: 'Royal Indian Sandalwood',
  description: 'Staging build. Not public.',
  robots: { index: false, follow: false },
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  let analyticsOn = false
  try {
    analyticsOn = (await getSwitches()).bannerAndAnalytics
  } catch {
    analyticsOn = false
  }
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
        <Analytics enabled={analyticsOn} gaId={process.env.NEXT_PUBLIC_GA_ID} />
      </body>
    </html>
  )
}
