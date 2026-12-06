/**
 * Google Consent Mode v2 defaults.
 *
 * In the EEA, the UK and Switzerland every consent type starts denied until the Google-certified
 * consent message (AdSense → Privacy & messaging → European regulations) updates it; elsewhere,
 * including India, the defaults are granted. Both Google Analytics and AdSense read these.
 */

/** ISO 3166-1 alpha-2 codes: EU 27, plus Iceland, Liechtenstein and Norway (EEA), the UK and Switzerland. */
export const CONSENT_REQUIRED_REGIONS = [
  'AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV',
  'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE',
  'IS', 'LI', 'NO',
  'GB', 'CH',
] as const

/**
 * Inline head script: defines dataLayer/gtag, sets consent defaults, then (when a GA measurement
 * ID is given) configures GA without an automatic page view (the root sends page views per route).
 */
export function gtagBootstrapScript(measurementId: string | null | undefined): string {
  const parts = [
    'window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}',
    `gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500,region:${JSON.stringify(CONSENT_REQUIRED_REGIONS)}});`,
    "gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'});",
  ]
  if (measurementId) {
    parts.push(`gtag('js',new Date());gtag('config','${measurementId}',{send_page_view:false});`)
  }
  return parts.join('')
}
