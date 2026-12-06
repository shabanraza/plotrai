import { describe, expect, it } from 'vitest'
import {
  CITY_BY_SLUG,
  CITY_CONTENT,
  buildCityInsights,
  cityRateStats,
  stageCostRows,
} from '#/data/city-construction-content'
import { CITY_RATES, STAGES, isBenchmarkCity } from '#/data/construction-cost-rates'

const city = (slug: string) => {
  const c = CITY_BY_SLUG.get(slug)
  if (!c) throw new Error(slug)
  return c
}

describe('city construction insights', () => {
  it('ranks a city only against cities from the same rate source', () => {
    const published = Object.keys(CITY_RATES).filter((c) => c !== 'Other' && !isBenchmarkCity(c))
    const benchmark = Object.keys(CITY_RATES).filter((c) => c !== 'Other' && isBenchmarkCity(c))
    const avg = published.reduce((s, c) => s + CITY_RATES[c].standard, 0) / published.length
    const stats = cityRateStats('Mumbai')!
    expect(stats.benchmark).toBe(false)
    expect(stats.count).toBe(published.length)
    expect(stats.average).toBeCloseTo(avg)
    expect(stats.higher).toBe(0)
    const kanpur = cityRateStats('Kanpur')!
    expect(kanpur.benchmark).toBe(true)
    expect(kanpur.count).toBe(benchmark.length)
  })

  it('tags benchmark cities with a lower-bound caveat', () => {
    for (const slug of ['bangalore', 'hyderabad', 'kolkata', 'gurgaon', 'kanpur']) {
      const c = CITY_BY_SLUG.get(slug)
      if (!c || !isBenchmarkCity(c.city)) continue
      expect(buildCityInsights(c)[0], slug).toContain('lower bound')
    }
  })

  it('never prints ₹0 lakh, including the gap to the average', () => {
    for (const c of CITY_CONTENT) {
      expect(buildCityInsights(c).join(' '), c.slug).not.toMatch(/₹0 lakh|₹0\.0 lakh/)
    }
  })

  it('splits a build into rupees per stage that add up to the total', () => {
    const rows = stageCostRows(CITY_RATES.Pune, 1000, 'standard')
    expect(rows).toHaveLength(STAGES.length)
    const sum = rows.reduce((s, r) => s + r.cost, 0)
    expect(sum).toBeCloseTo(1000 * CITY_RATES.Pune.standard)
  })

  it('writes insights unique to each city with no broken values', () => {
    const firsts = new Set<string>()
    for (const c of CITY_CONTENT) {
      const paras = buildCityInsights(c)
      expect(paras.length, c.slug).toBeGreaterThanOrEqual(3)
      const text = paras.join(' ')
      expect(text, c.slug).not.toMatch(/NaN|undefined|Infinity/)
      expect(text, c.slug).toContain(c.city)
      firsts.add(paras[0])
    }
    expect(firsts.size).toBe(CITY_CONTENT.length)
  })

  it('compares cities in the same state and links the stamp duty for the plot', () => {
    const pune = buildCityInsights(city('pune')).join(' ')
    expect(pune).toContain('Mumbai')
    expect(pune).toContain('Nagpur')
    // Pune has its own stamp duty row (7% for men)
    expect(pune).toContain('7%')
    const kochi = buildCityInsights(city('kochi')).join(' ')
    expect(kochi).toContain('Kerala')
  })
})
