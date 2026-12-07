import { describe, expect, it } from 'vitest'
import {
  LAND_UNIT_PAGES,
  LAND_UNIT_PAGE_BY_SLUG,
  buildUnitPageInsights,
  formatArea,
  otherUnitRows,
  regionalRows,
  unitName,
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

  it('never shows a 0 in the unit tables; tiny values keep significant digits', () => {
    for (const p of LAND_UNIT_PAGES) {
      for (const r of otherUnitRows(p)) expect(r.value, `${p.slug} ${r.unit}`).not.toMatch(/^0(\.0+)?$/)
      for (const r of regionalRows(p)?.rows ?? []) expect(r.value, `${p.slug} ${r.region}`).not.toMatch(/^0(\.0+)?$/)
    }
    expect(formatArea(0.0000092903)).toBe('0.00000929')
    expect(formatArea(0.0207)).toBe('0.0207')
  })

  it('makes the worked example multiply out exactly', () => {
    for (const p of LAND_UNIT_PAGES) {
      const first = buildUnitPageInsights(p)[0].replace(/,/g, '')
      const m = first.match(/([\d.]+) [^×÷]*([×÷]) ([\d.]+) = ([\d.]+)/)
      expect(m, p.slug).not.toBeNull()
      const [, a, op, b, c] = m!
      const got = op === '×' ? Number(a) * Number(b) : Number(a) / Number(b)
      expect(Math.abs(got - Number(c)) / Number(c), `${p.slug}: ${first}`).toBeLessThan(0.0005)
    }
    expect(buildUnitPageInsights(page('sq-m-to-sq-ft'))[0]).toContain('× 10.7639 =')
  })

  it('uses plural unit names', () => {
    expect(unitName('acre', 2)).toBe('acres')
    expect(unitName('hectare', 5)).toBe('hectares')
    expect(unitName('acre', 1)).toBe('acre')
    expect(unitName('sq ft', 5)).toBe('sq ft')
    expect(unitName('gaj', 5)).toBe('gaj')
    expect(buildUnitPageInsights(page('hectare-to-acre'))[0]).toMatch(/\d+ hectares/)
  })

  it('drops the house-plot paragraph on acre and hectare pages', () => {
    for (const slug of ['acre-to-sq-ft', 'acre-to-gaj', 'hectare-to-acre', 'sq-ft-to-acre', 'bigha-to-acre', 'bigha-to-hectare']) {
      expect(buildUnitPageInsights(page(slug)).join(' '), slug).not.toContain('30x40')
    }
  })

  it('leads the regional paragraph with the page’s own state', () => {
    const lead: Record<string, string> = {
      'bigha-to-sq-ft': 'In UP',
      'bigha-to-sq-ft-bihar': 'In Bihar',
      'bigha-to-sq-ft-rajasthan': 'In Rajasthan',
      'bigha-to-sq-ft-west-bengal': 'In West Bengal',
    }
    for (const [slug, start] of Object.entries(lead)) {
      const para = buildUnitPageInsights(page(slug)).find((t) => t.includes('not the same size'))
      expect(para, slug).toBeDefined()
      expect(para!.startsWith(start), `${slug}: ${para}`).toBe(true)
    }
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
