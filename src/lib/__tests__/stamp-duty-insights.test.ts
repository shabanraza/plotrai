import { describe, expect, it } from 'vitest'
import { STAMP_DUTY } from '#/data/stamp-duty-rates'
import {
  buildStateInsights,
  chargesFor,
  citiesWithDifferentRates,
  exampleRows,
  inr,
  stateTotals,
  valueLabel,
  womenConcessionStates,
} from '#/data/stamp-duty-insights'
import { STATE_CONTENT, buildStateFaqs, getStateEntry } from '#/data/state-stamp-duty-content'

const entry = (state: string) => {
  const e = STAMP_DUTY.find((s) => s.state === state)
  if (!e) throw new Error(state)
  return e
}

describe('stamp duty insights', () => {
  it('computes charges with the calculator maths, caps included', () => {
    expect(chargesFor(entry('Delhi (NCT)'), 'male', 5_000_000)).toEqual({
      stampDuty: 300_000,
      registration: 50_000,
      total: 350_000,
    })
    expect(chargesFor(entry('Haryana'), 'male', 10_000_000).registration).toBe(50_000)
    expect(chargesFor(entry('Uttarakhand'), 'male', 10_000_000).registration).toBe(50_000)
  })

  it('ranks every state by total charges, highest first', () => {
    const totals = stateTotals()
    expect(totals).toHaveLength(STAMP_DUTY.length)
    for (let i = 1; i < totals.length; i++) expect(totals[i - 1].male).toBeGreaterThanOrEqual(totals[i].male)
    expect(totals[0].state).toBe('Tamil Nadu')
  })

  it('lists only states where women pay less', () => {
    const states = womenConcessionStates().map((s) => s.state)
    expect(states).toContain('Delhi (NCT)')
    expect(states).not.toContain('Kerala')
    expect(states).toContain('Uttarakhand') // 3.75% on the first ₹25 lakh
    expect(states).toContain('Uttar Pradesh')
    expect(states).not.toContain('Karnataka')
  })

  it('finds cities with their own rate', () => {
    expect(citiesWithDifferentRates(entry('Maharashtra')).map((c) => c.city)).toEqual(['Pune'])
    expect(citiesWithDifferentRates(entry('Karnataka'))).toEqual([])
  })

  it('formats rupees and example values', () => {
    expect(inr(350000)).toBe('₹3,50,000')
    expect(valueLabel(5_000_000)).toBe('₹50 lakh')
    expect(valueLabel(10_000_000)).toBe('₹1 crore')
    expect(exampleRows(entry('Kerala'))[0].male.total).toBe(500_000)
  })

  it('writes state-specific insights with no broken values', () => {
    const seen = new Set<string>()
    for (const content of STATE_CONTENT) {
      const e = getStateEntry(content.state)!
      const paras = buildStateInsights(e, content.displayName)
      expect(paras.length, content.slug).toBeGreaterThanOrEqual(2)
      const text = paras.join(' ')
      expect(text).not.toMatch(/NaN|undefined|Infinity/)
      expect(text).toContain(content.displayName)
      seen.add(paras[0])
    }
    expect(seen.size).toBe(STATE_CONTENT.length)
    expect(buildStateInsights(entry('Maharashtra'), 'Maharashtra').join(' ')).toContain('Pune')
    expect(buildStateInsights(entry('Haryana'), 'Haryana').join(' ')).toContain('tops out at ₹50,000')
  })

  it('uses the verified rules and hedges in the page text and FAQs', () => {
    const all = STATE_CONTENT.flatMap((c) => [
      ...buildStateInsights(getStateEntry(c.state)!, c.displayName),
      ...(c.extraContext ?? []),
      ...buildStateFaqs(c).map((f) => f.a),
    ]).join(' ')
    expect(all).not.toMatch(/₹10,000 rebate|Some sources quote|in urban areas, regardless/)
    const up = STATE_CONTENT.find((s) => s.slug === 'uttar-pradesh')!
    const upText = [...(up.extraContext ?? []), ...buildStateFaqs(up).map((f) => f.a)].join(' ')
    expect(upText).toContain('decided at the sub-registrar office')
    const uk = buildStateInsights(entry('Uttarakhand'), 'Uttarakhand').join(' ')
    expect(uk).toContain('twice in her lifetime')
    expect(uk).toContain('₹2,18,750')
    const cg = buildStateInsights(entry('Chhattisgarh'), 'Chhattisgarh').join(' ')
    expect(cg).toContain('Joint ownership treatment not confirmed')
    for (const slug of ['karnataka', 'uttar-pradesh', 'haryana', 'uttarakhand', 'chhattisgarh']) {
      expect(STATE_CONTENT.find((s) => s.slug === slug)!.lastVerified, slug).toBe('Dec 2026')
    }
  })

  it('applies the registration cap in the ₹1 crore FAQ', () => {
    const haryana = STATE_CONTENT.find((s) => s.slug === 'haryana')!
    const faq = buildStateFaqs(haryana).find((f) => f.q.includes('₹1 crore'))!
    expect(faq.a).toContain('₹50,000 registration')
    expect(faq.a).not.toContain('₹1 lakh registration')
  })
})
