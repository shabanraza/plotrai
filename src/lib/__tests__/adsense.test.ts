import { describe, expect, it } from 'vitest'
import { adsTxtBody, adsTxtLine, adsenseScriptSrc, normaliseAdsenseClient } from '#/lib/adsense'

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

describe('adsenseScriptSrc', () => {
  it('points at the adsbygoogle loader with the client ID', () => {
    expect(adsenseScriptSrc('ca-pub-7735887486160202')).toBe(
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7735887486160202',
    )
  })
})
