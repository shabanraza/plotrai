import { describe, expect, it } from 'vitest'
import {
  ADS_EXCLUDED_PATHS,
  adsTxtBody,
  adsTxtLine,
  adsTxtResponse,
  adsenseScriptSrc,
  inContentAdIndex,
  isAdsAllowedPath,
  normaliseAdsenseClient,
} from '#/lib/adsense'

describe('normaliseAdsenseClient', () => {
  it('accepts a ca-pub ID and trims whitespace', () => {
    expect(normaliseAdsenseClient(' ca-pub-7735887486160202 ')).toBe('ca-pub-7735887486160202')
  })

  it('returns null for empty, missing or malformed values', () => {
    expect(normaliseAdsenseClient(undefined)).toBeNull()
    expect(normaliseAdsenseClient('')).toBeNull()
    expect(normaliseAdsenseClient('   ')).toBeNull()
    expect(normaliseAdsenseClient('pub-7735887486160202')).toBeNull()
    expect(normaliseAdsenseClient('ca-pub-abc')).toBeNull()
    expect(normaliseAdsenseClient('ca-pub-123"><script>')).toBeNull()
  })
})

describe('adsTxtLine', () => {
  it('builds the Google seller line from the ca-pub client ID', () => {
    expect(adsTxtLine('ca-pub-7735887486160202')).toBe(
      'google.com, pub-7735887486160202, DIRECT, f08c47fec0942fa0',
    )
  })

  it('returns null when AdSense is not configured', () => {
    expect(adsTxtLine(undefined)).toBeNull()
    expect(adsTxtLine('')).toBeNull()
    expect(adsTxtLine('not-an-id')).toBeNull()
  })
})

describe('adsTxtBody', () => {
  it('ends the file with a newline', () => {
    expect(adsTxtBody('ca-pub-7735887486160202')).toBe(
      'google.com, pub-7735887486160202, DIRECT, f08c47fec0942fa0\n',
    )
  })

  it('returns null when AdSense is not configured', () => {
    expect(adsTxtBody('')).toBeNull()
  })
})

describe('adsTxtResponse (GET /ads.txt)', () => {
  it('returns 200 with the exact body, plain-text type and cache headers when configured', async () => {
    const res = adsTxtResponse('ca-pub-7735887486160202')
    expect(res.status).toBe(200)
    expect(await res.text()).toBe('google.com, pub-7735887486160202, DIRECT, f08c47fec0942fa0\n')
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(res.headers.get('cache-control')).toBe('public, max-age=3600, s-maxage=86400')
  })

  it('returns 404 when AdSense is not configured', async () => {
    const res = adsTxtResponse(null)
    expect(res.status).toBe(404)
    expect(res.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(await res.text()).not.toContain('google.com')
  })
})

describe('adsenseScriptSrc', () => {
  it('points at the adsbygoogle loader with the client ID', () => {
    expect(adsenseScriptSrc('ca-pub-7735887486160202')).toBe(
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7735887486160202',
    )
  })
})

describe('isAdsAllowedPath', () => {
  it('blocks legal, contact and about pages, with or without a trailing slash', () => {
    for (const path of ADS_EXCLUDED_PATHS) {
      expect(isAdsAllowedPath(path)).toBe(false)
      expect(isAdsAllowedPath(`${path}/`)).toBe(false)
    }
    expect(ADS_EXCLUDED_PATHS).toEqual(
      expect.arrayContaining(['/privacy-policy', '/terms', '/disclaimer', '/contact', '/about']),
    )
  })

  it('allows content pages, including ones whose slug merely starts with an excluded word', () => {
    expect(isAdsAllowedPath('/')).toBe(true)
    expect(isAdsAllowedPath('/blog/cement-vs-rmc')).toBe(true)
    expect(isAdsAllowedPath('/material-calculator')).toBe(true)
    expect(isAdsAllowedPath('/stamp-duty/maharashtra')).toBe(true)
    expect(isAdsAllowedPath('/terms-of-sale-guide')).toBe(true)
  })
})

describe('inContentAdIndex', () => {
  it('places no in-content ad in articles with fewer than three sections', () => {
    expect(inContentAdIndex(0)).toBe(-1)
    expect(inContentAdIndex(2)).toBe(-1)
  })

  it('goes after the 2nd section in three-section articles', () => {
    expect(inContentAdIndex(3)).toBe(1)
  })

  it('goes after the 3rd section in longer articles', () => {
    expect(inContentAdIndex(4)).toBe(2)
    expect(inContentAdIndex(10)).toBe(2)
  })
})
