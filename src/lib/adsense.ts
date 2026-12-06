/**
 * Google AdSense configuration.
 *
 * The publisher ID comes from the VITE_ADSENSE_CLIENT build variable (Cloudflare Workers Builds →
 * Settings → Build → Variables), inlined by Vite at build time. When it is empty or malformed,
 * nothing ad-related renders: no loader script, no verification meta, no ad slots, and /ads.txt
 * returns 404.
 */

/** Google's certification authority ID for its seller account, fixed for every AdSense publisher. */
const GOOGLE_CERT_AUTHORITY_ID = 'f08c47fec0942fa0'

const CLIENT_PATTERN = /^ca-pub-\d{10,20}$/

/** Returns the trimmed ca-pub ID, or null when it is missing or not a valid AdSense client ID. */
export function normaliseAdsenseClient(value: string | undefined | null): string | null {
  const trimmed = (value ?? '').trim()
  return CLIENT_PATTERN.test(trimmed) ? trimmed : null
}

/** The single ads.txt line authorising Google to sell this site's inventory. */
export function adsTxtLine(client: string | undefined | null): string | null {
  const id = normaliseAdsenseClient(client)
  if (!id) return null
  return `google.com, ${id.replace(/^ca-/, '')}, DIRECT, ${GOOGLE_CERT_AUTHORITY_ID}`
}

/** The full ads.txt file body (newline-terminated), or null when AdSense is not configured. */
export function adsTxtBody(client: string | undefined | null): string | null {
  const line = adsTxtLine(client)
  return line ? `${line}\n` : null
}

/** The /ads.txt response: the seller line when configured, otherwise a plain 404. */
export function adsTxtResponse(client: string | undefined | null): Response {
  const body = adsTxtBody(client)
  if (!body) {
    return new Response('Not found\n', {
      status: 404,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    })
  }
  return new Response(body, {
    status: 200,
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=3600, s-maxage=86400',
    },
  })
}

/**
 * Pages that never load AdSense (so Auto ads can't place anything there): legal pages, contact,
 * and about (too little content of its own). Not-found and error pages are excluded separately by
 * route status in AdsenseLoader. Belt and braces: exclude these in AdSense → Auto ads → page
 * exclusions too.
 */
export const ADS_EXCLUDED_PATHS = [
  '/privacy-policy',
  '/terms',
  '/disclaimer',
  '/contact',
  '/about',
] as const

export function isAdsAllowedPath(pathname: string): boolean {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  return !(ADS_EXCLUDED_PATHS as ReadonlyArray<string>).includes(path)
}

/**
 * Index of the article section after which the in-content ad goes: after the 3rd section, or the
 * 2nd in three-section articles, so a full section always separates it from the calculator link
 * (after section 1) and the FAQ. -1 means no in-content ad.
 */
export function inContentAdIndex(sectionCount: number): number {
  return sectionCount >= 3 ? Math.min(2, sectionCount - 2) : -1
}

/** id of the injected loader <script>, used to load it once and to check it's on the page. */
export const ADSENSE_LOADER_ID = 'adsbygoogle-loader'

export function adsenseScriptSrc(client: string): string {
  return `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}`
}

/** The configured publisher ID for this build, or null when ads are off. */
export const ADSENSE_CLIENT = normaliseAdsenseClient(import.meta.env.VITE_ADSENSE_CLIENT)

/**
 * Ad unit (slot) IDs from AdSense → Ads → By ad unit. Leave a slot undefined to render nothing in
 * that position (Auto ads, chosen in the AdSense UI, can still fill the page). Slot IDs are public.
 */
export const AD_SLOTS: {
  articleRail?: string
  articleInContent?: string
  toolBelowResults?: string
} = {
  articleRail: undefined,
  articleInContent: undefined,
  toolBelowResults: undefined,
}
