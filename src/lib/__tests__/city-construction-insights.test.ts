import { describe, expect, it } from 'vitest'
import {
  CITY_BY_SLUG,
  CITY_CONTENT,
  buildCityInsights,
  cityRateStats,
  stageCostRows,
} from '#/data/city-construction-content'
import { CITY_RATES, STAGES } from '#/data/construction-cost-rates'

const city = (slug: string) => {
  const c = CITY_BY_SLUG.get(slug)
  if (!c) throw new Error(slug)
  return c
}

describe('city construction insights', () => {
  it('compares a city with the average of tracked cities', () => {
    const names = Object.keys(CITY_RATES).filter((c) => c !== 'Other')
    const avg = names.reduce((s, c) => s + CITY_RATES[c].standard, 0) / names.length
    const stats = cityRateStats('Mumbai')!
    expect(stats.count).toBe(names.length)
    expect(stats.average).toBeCloseTo(avg)
    expect(stats.higher).toBe(0)
    expect(cityRateStats('Kanpur')!.lower).toBe(0)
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
