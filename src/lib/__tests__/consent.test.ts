import { describe, expect, it } from 'vitest'
import { CONSENT_REQUIRED_REGIONS, gtagBootstrapScript } from '#/lib/consent'

describe('CONSENT_REQUIRED_REGIONS', () => {
  it('covers the EEA (EU 27 + Iceland, Liechtenstein, Norway), the UK and Switzerland', () => {
    expect(CONSENT_REQUIRED_REGIONS).toHaveLength(32)
    expect(new Set(CONSENT_REQUIRED_REGIONS).size).toBe(32)
    for (const code of ['DE', 'FR', 'IE', 'IS', 'LI', 'NO', 'GB', 'CH']) {
      expect(CONSENT_REQUIRED_REGIONS).toContain(code)
    }
    expect(CONSENT_REQUIRED_REGIONS).not.toContain('IN')
  })
})

describe('gtagBootstrapScript', () => {
  const script = gtagBootstrapScript('G-TEST123')

  it('denies every consent type by default in the consent regions, waiting 500ms for the CMP', () => {
    expect(script).toContain(
      `gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500,region:${JSON.stringify(CONSENT_REQUIRED_REGIONS)}})`,
    )
  })

  it('keeps consent granted elsewhere (India and the rest of the world)', () => {
    expect(script).toContain(
      "gtag('consent','default',{ad_storage:'granted',ad_user_data:'granted',ad_personalization:'granted',analytics_storage:'granted'})",
    )
  })

  it('sets consent defaults before GA config', () => {
    const consentAt = script.indexOf("gtag('consent'")
    const configAt = script.indexOf("gtag('config','G-TEST123'")
    expect(consentAt).toBeGreaterThan(-1)
    expect(configAt).toBeGreaterThan(consentAt)
    expect(script).toContain('send_page_view:false')
  })

  it('still sets consent defaults (for AdSense) when GA is not configured', () => {
    const adsOnly = gtagBootstrapScript(null)
    expect(adsOnly).toContain("gtag('consent','default'")
    expect(adsOnly).not.toContain("gtag('config'")
  })
})
