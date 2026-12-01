import React from 'react'

export const metadata = {
  title: 'Royal Indian Sandalwood',
  description: 'Staging build. Not public.',
  robots: { index: false, follow: false },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <main>{children}</main>
      </body>
    </html>
  )
}
