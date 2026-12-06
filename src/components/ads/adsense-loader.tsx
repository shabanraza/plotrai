import { useRouterState } from '@tanstack/react-router'
import { useEffect } from 'react'
import { ADSENSE_CLIENT, ADSENSE_LOADER_ID, adsenseScriptSrc, isAdsAllowedPath } from '#/lib/adsense'

/**
 * Adds the adsbygoogle loader <script> to <head> once. Returns true when it is on the page.
 * Client-only: call from an effect, never during render.
 */
export function ensureAdsenseLoader(client: string): boolean {
  if (typeof document === 'undefined') return false
  if (document.getElementById(ADSENSE_LOADER_ID)) return true
  const script = document.createElement('script')
  script.id = ADSENSE_LOADER_ID
  script.async = true
  script.src = adsenseScriptSrc(client)
  script.crossOrigin = 'anonymous'
  document.head.appendChild(script)
  return true
}

/**
 * Loads AdSense after hydration, and only on pages allowed to carry ads: never on the excluded
 * legal/contact/about pages (ADS_EXCLUDED_PATHS) or on not-found and error pages, so Auto ads
 * can't place anything there on a fresh page load. The google-adsense-account meta tag stays
 * server-rendered on every page for site verification.
 */
export function AdsenseLoader() {
  const pathname = useRouterState({
    select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname,
  })
  const isErrorPage = useRouterState({
    select: (s) =>
      s.matches.some((m) => m.status === 'notFound' || m.status === 'error' || m.globalNotFound),
  })

  useEffect(() => {
    if (!ADSENSE_CLIENT || isErrorPage || !isAdsAllowedPath(pathname)) return
    ensureAdsenseLoader(ADSENSE_CLIENT)
  }, [pathname, isErrorPage])

  return null
}
