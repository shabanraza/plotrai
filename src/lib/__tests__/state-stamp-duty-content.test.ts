import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  STATE_CONTENT,
  buildStateFaqs,
  buildStateMeta,
  getStateEntry,
} from '#/data/state-stamp-duty-content'
import { calculateStampDuty } from '../stamp-duty'

const SITEMAP = readFileSync(resolve(process.cwd(), 'public/sitemap.xml'), 'utf8')

describe('state stamp duty pages', () => {
  it('maps every state page to a rate entry, sitemap URL and FAQs', () => {
    for (const content of STATE_CONTENT) {
      expect(getStateEntry(content.state), content.state).toBeDefined()
      expect(SITEMAP).toContain(`https://plotrai.in/stamp-duty/${content.slug}`)
      expect(buildStateFaqs(content).length).toBeGreaterThanOrEqual(5)
    }
  })

  it('writes search titles that match how people search each state', () => {
    const meta = (slug: string) => buildStateMeta(STATE_CONTENT.find((s) => s.slug === slug)!)!

    // No concession: lead with "stamp duty and registration charges in <state>".
    expect(meta('gujarat').title).toBe(
      'Stamp Duty and Registration Charges in Gujarat 2026: 4.9% + 1% · Plotr Ai',
    )
    expect(meta('gujarat').description).toContain('4.9% for both men and women')

    // Concession: the women's rate is in the title.
    expect(meta('punjab').title).toBe(
      'Stamp Duty in Punjab 2026: 7%, 5% for Women + 1% Registration · Plotr Ai',
    )
    expect(meta('punjab').description).toContain('7% for men and 5% for women')

    for (const content of STATE_CONTENT) {
      const m = buildStateMeta(content)!
      expect(m.description.length, content.slug).toBeLessThanOrEqual(200)
      const questions = buildStateFaqs(content).map((f) => f.q)
      expect(questions.some((q) => q.includes('for women')), content.slug).toBe(true)
      expect(questions.some((q) => q.includes('sale deed')), content.slug).toBe(true)
    }
  })

  it('cites an https source for every state added from secondary sources', () => {
    for (const slug of ['uttarakhand', 'jharkhand', 'jammu-kashmir', 'chhattisgarh']) {
      const content = STATE_CONTENT.find((s) => s.slug === slug)
      expect(content?.rateSources?.length, slug).toBeGreaterThan(0)
      for (const s of content?.rateSources ?? []) if (s.url) expect(s.url).toMatch(/^https:\/\//)
      expect(content?.rateSources?.some((s) => s.url), slug).toBe(true)
    }
  })

  it('applies the Uttarakhand ₹50,000 registration cap (16 Nov 2025 notification)', () => {
    const rate = getStateEntry('Uttarakhand')!.default
    const result = calculateStampDuty({
      propertyValue: 5_000_000,
      rate,
      gender: 'male',
      loanLtvPercent: 0,
    })
    expect(result.stampDutyAmount).toBe(250_000)
    expect(result.registrationAmount).toBe(50_000)
  })
})
