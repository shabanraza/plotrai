import type { StampDutyRate } from '#/data/stamp-duty-rates'

export type StampDutyGender = 'male' | 'female' | 'joint'

export interface StampDutyInput {
  propertyValue: number
  rate: StampDutyRate
  gender: StampDutyGender
  loanLtvPercent: number
  /**
   * STAMP_DUTY state name ("Uttarakhand", "Uttar Pradesh"). When given, the value-dependent rules in
   * rateForValue() and registrationFor() are applied, so the calculator, state pages and guides all
   * use the same maths.
   */
  state?: string
}

export interface StampDutyResult {
  stampDutyPercent: number
  stampDutyAmount: number
  registrationAmount: number
  totalGovernmentCharges: number
  downPayment: number
  totalCashRequired: number
}

/**
 * Value-dependent stamp duty rules. Every rule that cannot be expressed as a flat rate in
 * STAMP_DUTY lives here and nowhere else. Rules read the percentages from the rate passed in, so a
 * city-level or edited rate still flows through them. Last verified: Dec 2026.
 */

/**
 * Uttar Pradesh: a woman sole buyer gets 1% off stamp duty (the female rate in the data) on property
 * worth up to ₹1 crore (UP cabinet decision, 22 Jul 2025). Above ₹1 crore we use the male rate, the
 * conservative choice. Joint male-female ownership uses the joint rate in the data (7%).
 */
export const UP_WOMEN_LIMIT = 10_000_000

/**
 * Uttarakhand: women pay the female rate (3.75%) on the first ₹25 lakh of value and the male rate
 * (5%) on the rest (Stamp and Registration Department notifications of 31 Jul 2017 and 16 Nov 2025).
 */
export const UTTARAKHAND_WOMEN_LIMIT = 2_500_000

/** Chhattisgarh: a woman sole buyer pays half the registration fee from FY 2026–27 (cabinet, 15 Apr 2026). */
export const CHHATTISGARH_WOMEN_REGISTRATION_SHARE = 0.5

/** The stamp duty rate that applies to a property of this value in this state. */
export function rateForValue(state: string | undefined, rate: StampDutyRate, value: number): StampDutyRate {
  const v = positive(value)
  if (state === 'Uttar Pradesh' && v > UP_WOMEN_LIMIT) {
    return { ...rate, female: rate.male }
  }
  if (state === 'Uttarakhand' && v > UTTARAKHAND_WOMEN_LIMIT) {
    const blended = (UTTARAKHAND_WOMEN_LIMIT * rate.female + (v - UTTARAKHAND_WOMEN_LIMIT) * rate.male) / v
    return { ...rate, female: blended }
  }
  return rate
}

/** Registration fee percentage for this buyer, before any cap. */
export function registrationPercentFor(state: string | undefined, rate: StampDutyRate, gender: StampDutyGender) {
  return state === 'Chhattisgarh' && gender === 'female'
    ? rate.registration * CHHATTISGARH_WOMEN_REGISTRATION_SHARE
    : rate.registration
}

/** Registration fee for this buyer, after any gender rule and the cap. */
export function registrationFor(
  state: string | undefined,
  rate: StampDutyRate,
  gender: StampDutyGender,
  value: number,
) {
  const uncapped = positive(value) * percent(registrationPercentFor(state, rate, gender))
  return rate.registrationCap ? Math.min(uncapped, rate.registrationCap) : uncapped
}

export function calculateStampDuty(input: StampDutyInput): StampDutyResult {
  const propertyValue = positive(input.propertyValue)
  const rate = rateForValue(input.state, input.rate, propertyValue)
  const loanLtv = Math.min(Math.max(percent(input.loanLtvPercent), 0), 0.9)
  const stampDutyPercent = rate[input.gender]
  const stampDutyAmount = propertyValue * percent(stampDutyPercent)
  const registrationAmount = registrationFor(input.state, rate, input.gender, propertyValue)
  const totalGovernmentCharges = stampDutyAmount + registrationAmount
  const downPayment = propertyValue * (1 - loanLtv)

  return {
    stampDutyPercent,
    stampDutyAmount,
    registrationAmount,
    totalGovernmentCharges,
    downPayment,
    totalCashRequired: totalGovernmentCharges + downPayment,
  }
}

function positive(value: number) {
  return Number.isFinite(value) && value > 0 ? value : 0
}

function percent(value: number) {
  return Number.isFinite(value) ? value / 100 : 0
}
