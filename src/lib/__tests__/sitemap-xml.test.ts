// @vitest-environment jsdom
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

const XML = readFileSync(resolve(process.cwd(), 'public/sitemap.xml'), 'utf8')

describe('public/sitemap.xml', () => {
  const doc = new DOMParser().parseFromString(XML, 'application/xml')

  it('parses as XML', () => {
    expect(doc.getElementsByTagName('parsererror')).toHaveLength(0)
    expect(doc.documentElement.nodeName).toBe('urlset')
  })

  it('has exactly one loc and one lastmod in every url, and no duplicate URLs', () => {
    const urls = Array.from(doc.getElementsByTagName('url'))
    expect(urls.length).toBeGreaterThan(100)
    const locs = new Set<string>()
    for (const url of urls) {
      const loc = url.getElementsByTagName('loc')
      expect(loc, url.textContent).toHaveLength(1)
      expect(url.getElementsByTagName('lastmod')).toHaveLength(1)
      const href = loc[0].textContent
      expect(locs.has(href), href).toBe(false)
      locs.add(href)
    }
  })

  it('leaves out the solar city pages, which are noindex', () => {
    const locs = Array.from(doc.getElementsByTagName('loc')).map(
      (l) => l.textContent ?? '',
    )
    expect(locs.some((l) => l.includes('/solar-panel-cost/'))).toBe(false)
    expect(locs).toContain('https://plotrai.in/solar-panel-cost-calculator')
  })
})
