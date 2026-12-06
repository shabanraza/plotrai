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
