import { describe, expect, it } from 'vitest'
import { STAMP_DUTY } from '#/data/stamp-duty-rates'
import { calculateStampDuty, rateForValue } from '../stamp-duty'
import type { StampDutyGender } from '../stamp-duty'

const entry = (state: string) => {
  const e = STAMP_DUTY.find((s) => s.state === state)
  if (!e) throw new Error(state)
  return e
}

const duty = (state: string, gender: StampDutyGender, value: number) =>
  calculateStampDuty({ propertyValue: value, rate: entry(state).default, gender, loanLtvPercent: 0, state })

describe('value-dependent stamp duty rules (single source of truth, verified Dec 2026)', () => {
  it('UP: women pay 6% up to ₹1 crore and 7% above; joint pays 7%', () => {
    expect(duty('Uttar Pradesh', 'male', 5_000_000).stampDutyPercent).toBe(7)
    expect(duty('Uttar Pradesh', 'female', 5_000_000).stampDutyPercent).toBe(6)
    expect(duty('Uttar Pradesh', 'female', 10_000_000).stampDutyPercent).toBe(6)
    expect(duty('Uttar Pradesh', 'female', 15_000_000).stampDutyPercent).toBe(7)
    expect(duty('Uttar Pradesh', 'joint', 5_000_000).stampDutyPercent).toBe(7)
    expect(duty('Uttar Pradesh', 'male', 50_000_000).registrationAmount).toBe(500_000) // 1%, no cap
  })

  it('Uttarakhand: women pay 3.75% on the first ₹25 lakh and 5% on the rest', () => {
    expect(duty('Uttarakhand', 'female', 2_000_000).stampDutyAmount).toBe(75_000) // 3.75%
    // ₹25L × 3.75% + ₹25L × 5% = 93,750 + 1,25,000
    expect(duty('Uttarakhand', 'female', 5_000_000).stampDutyAmount).toBeCloseTo(218_750)
    expect(duty('Uttarakhand', 'male', 5_000_000).stampDutyAmount).toBe(250_000)
  })

  it('Uttarakhand: registration is 2% capped at ₹50,000', () => {
    expect(duty('Uttarakhand', 'male', 2_000_000).registrationAmount).toBe(40_000)
    expect(duty('Uttarakhand', 'male', 10_000_000).registrationAmount).toBe(50_000)
  })

  it('Karnataka: 5% stamp duty for everyone and 2% registration, no slabs by default', () => {
    for (const g of ['male', 'female', 'joint'] as const) {
      expect(duty('Karnataka', g, 1_500_000).stampDutyAmount).toBe(75_000)
    }
    expect(duty('Karnataka', 'male', 3_000_000).registrationAmount).toBe(60_000)
    expect(entry('Karnataka').cities?.every((c) => c.rates.registration === 2)).toBe(true)
  })

  it('Haryana: registration caps at ₹50,000', () => {
    expect(duty('Haryana', 'male', 10_000_000).registrationAmount).toBe(50_000)
    expect(duty('Haryana', 'male', 3_000_000).registrationAmount).toBe(30_000)
  })

  it('Chhattisgarh: a woman sole buyer pays half the registration fee; joint pays the full fee', () => {
    expect(duty('Chhattisgarh', 'male', 5_000_000).registrationAmount).toBe(200_000)
    expect(duty('Chhattisgarh', 'female', 5_000_000).registrationAmount).toBe(100_000)
    expect(duty('Chhattisgarh', 'joint', 5_000_000).registrationAmount).toBe(200_000)
  })

  it('leaves states without rules on their flat rate, and ignores rules when no state is given', () => {
    const delhi = entry('Delhi (NCT)').default
    expect(rateForValue('Delhi (NCT)', delhi, 5_000_000)).toBe(delhi)
    const up = entry('Uttar Pradesh').default
    expect(
      calculateStampDuty({ propertyValue: 15_000_000, rate: up, gender: 'female', loanLtvPercent: 0 }).stampDutyPercent,
    ).toBe(6)
  })
})
