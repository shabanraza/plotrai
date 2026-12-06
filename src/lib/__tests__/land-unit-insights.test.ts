import { describe, expect, it } from 'vitest'
import {
  LAND_UNIT_PAGES,
  LAND_UNIT_PAGE_BY_SLUG,
  buildUnitPageInsights,
  otherUnitRows,
  regionalRows,
} from '#/data/land-unit-pages'

function page(slug: string) {
  const p = LAND_UNIT_PAGE_BY_SLUG.get(slug)
  if (!p) throw new Error(`missing page ${slug}`)
  return p
}

describe('land unit page insights', () => {
  it('lists one unit in other units, without the page units', () => {
    const rows = otherUnitRows(page('gaj-to-sq-ft'))
    expect(rows.find((r) => r.unit === 'sq ft')).toBeUndefined()
    expect(rows.find((r) => r.unit === 'gaj')).toBeUndefined()
    expect(rows.find((r) => r.unit === 'sq m')?.value).toBe('0.8361')
    expect(rows.find((r) => r.unit === 'cent')?.value).toBe('0.0207')
  })

  it('converts the same amount at each regional bigha size', () => {
    const rows = regionalRows(page('bigha-to-sq-ft'))!
    expect(rows.amount).toBe(2)
    expect(rows.rows.find((r) => r.region === 'West Bengal')?.value).toBe('28,800')
    expect(rows.rows.find((r) => r.region === 'Bihar')?.value).toBe('54,440')
  })

  it('works out how many local units a fixed area is when the varying unit is the target', () => {
    const rows = regionalRows(page('sq-ft-to-bigha'))!
    expect(rows.amount).toBe(27000)
    expect(rows.rows.find((r) => r.region === 'West Bengal')?.value).toBe('1.875')
  })

  it('skips the regional table when the ratio holds everywhere', () => {
    expect(regionalRows(page('bigha-to-biswa'))).toBeUndefined()
    expect(regionalRows(page('gaj-to-sq-ft'))).toBeUndefined()
  })

  it('writes page-specific paragraphs with worked arithmetic', () => {
    const seen = new Set<string>()
    for (const p of LAND_UNIT_PAGES) {
      const paras = buildUnitPageInsights(p)
      expect(paras.length, p.slug).toBeGreaterThanOrEqual(2)
      const text = paras.join(' ')
      expect(text, p.slug).not.toMatch(/NaN|undefined|Infinity/)
      seen.add(paras[0])
    }
    expect(seen.size).toBe(LAND_UNIT_PAGES.length)
    expect(buildUnitPageInsights(page('gaj-to-sq-ft')).join(' ')).toContain('30x40')
    expect(buildUnitPageInsights(page('bigha-to-sq-ft')).join(' ')).toContain('West Bengal')
  })
})
