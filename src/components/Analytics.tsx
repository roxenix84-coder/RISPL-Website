'use client'
import Script from 'next/script'
import { useEffect, useState } from 'react'

/**
 * GA4 loads only when (1) the go-live switch for banner and analytics is on (server decides, passed as `enabled`),
 * and (2) the visitor accepted analytics (cookie rispl_consent contains "analytics"). No personal data is sent.
 */
export default function Analytics({ enabled, gaId }: { enabled: boolean; gaId?: string }) {
  const [consented, setConsented] = useState(false)
  useEffect(() => {
    const check = () => setConsented(/(?:^|; )rispl_consent=[^;]*analytics/.test(document.cookie))
    check()
    window.addEventListener('rispl-consent-change', check)
    return () => window.removeEventListener('rispl-consent-change', check)
  }, [])
  if (!enabled || !consented || !gaId) return null
  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">{`
        window.dataLayer = window.dataLayer || [];
        function gtag(){dataLayer.push(arguments);}
        gtag('js', new Date());
        gtag('config', '${gaId}', { anonymize_ip: true, allow_google_signals: false, allow_ad_personalization_signals: false });
      `}</Script>
    </>
  )
}
