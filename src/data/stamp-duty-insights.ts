import { STAMP_DUTY } from './stamp-duty-rates'
import type { StampDutyRate, StateEntry } from './stamp-duty-rates'
import { calculateStampDuty } from '#/lib/stamp-duty'
import type { StampDutyGender } from '#/lib/stamp-duty'

/**
 * Worked rupee examples and cross-state comparisons for the stamp duty pages and guides.
 * Every figure is computed from STAMP_DUTY with the calculator's own maths (calculateStampDuty),
 * so the prose cannot drift from the rate table.
 *
 * Two state rules live only in the rate notes, not in the flat rate fields, so they are applied
 * here for the worked examples:
 * - Karnataka: 2% below ₹21 lakh, 3% for ₹21–45 lakh, 5% above (note on the Karnataka entry).
 * - Uttarakhand: the 3.75% women's rate applies only up to ₹25 lakh; above that women pay 5%.
 * Example values start at ₹50 lakh, so both rules resolve to the headline rate for men.
 */

/** Property values used in worked examples, in rupees. */
export const EXAMPLE_VALUES: ReadonlyArray<number> = [5_000_000, 7_500_000, 10_000_000]

/** Value used for the cross-state comparison. */
export const COMPARISON_VALUE = 5_000_000

const KARNATAKA_SLABS: ReadonlyArray<{ upTo: number; percent: number }> = [
  { upTo: 2_100_000, percent: 2 },
  { upTo: 4_500_000, percent: 3 },
]

const UTTARAKHAND_WOMEN_LIMIT = 2_500_000

/** The stamp duty rate for a buyer at a given property value, with the slab rules above applied. */
export function rateForValue(entry: StateEntry, value: number): StampDutyRate {
  const r = entry.default
  if (entry.state === 'Karnataka') {
    const slab = KARNATAKA_SLABS.find((s) => value < s.upTo)
    if (slab) return { ...r, male: slab.percent, female: slab.percent, joint: slab.percent }
  }
  if (entry.state === 'Uttarakhand' && value > UTTARAKHAND_WOMEN_LIMIT) {
    return { ...r, female: r.male }
  }
  return r
}

export interface Charges {
  stampDuty: number
  registration: number
  total: number
}

export function chargesFor(entry: StateEntry, gender: StampDutyGender, value: number): Charges {
  const result = calculateStampDuty({
    propertyValue: value,
    rate: rateForValue(entry, value),
    gender,
    loanLtvPercent: 0,
  })
  return {
    stampDuty: result.stampDutyAmount,
    registration: result.registrationAmount,
    total: result.totalGovernmentCharges,
  }
}

/** "₹3,50,000" */
export function inr(n: number) {
  return `₹${Math.round(n).toLocaleString('en-IN')}`
}

/** "₹50 lakh" / "₹1 crore" for round example values. */
export function valueLabel(n: number) {
  if (n >= 10_000_000) return `₹${(n / 10_000_000).toLocaleString('en-IN', { maximumFractionDigits: 2 })} crore`
  return `₹${(n / 100_000).toLocaleString('en-IN', { maximumFractionDigits: 1 })} lakh`
}

export interface StateTotal {
  state: string
  male: number
  female: number
}

/** Government charges on the same property in every state, highest first for male buyers. */
export function stateTotals(value = COMPARISON_VALUE): ReadonlyArray<StateTotal> {
  return STAMP_DUTY.map((entry) => ({
    state: entry.state,
    male: chargesFor(entry, 'male', value).total,
    female: chargesFor(entry, 'female', value).total,
  })).sort((a, b) => b.male - a.male || a.state.localeCompare(b.state))
}

/** States where a woman buyer pays less than a man on a property of this value, biggest saving first. */
export function womenConcessionStates(value = COMPARISON_VALUE) {
  return stateTotals(value)
    .map((t) => ({ state: t.state, saving: t.male - t.female }))
    .filter((t) => t.saving > 0)
    .sort((a, b) => b.saving - a.saving || a.state.localeCompare(b.state))
}

export interface ExampleRow {
  value: number
  male: Charges
  female: Charges
  joint: Charges
}

export function exampleRows(entry: StateEntry): ReadonlyArray<ExampleRow> {
  return EXAMPLE_VALUES.map((value) => ({
    value,
    male: chargesFor(entry, 'male', value),
    female: chargesFor(entry, 'female', value),
    joint: chargesFor(entry, 'joint', value),
  }))
}

/** Cities whose rate row differs from the state default. */
export function citiesWithDifferentRates(entry: StateEntry) {
  const d = entry.default
  return (entry.cities ?? []).filter(
    (c) =>
      c.rates.male !== d.male ||
      c.rates.female !== d.female ||
      c.rates.joint !== d.joint ||
      c.rates.registration !== d.registration,
  )
}

/**
 * Paragraphs unique to one state: its rank among the states we track, how far it sits from the
 * average, what a woman buyer saves in rupees, where its cities differ and how caps change the
 * maths on bigger purchases.
 */
export function buildStateInsights(entry: StateEntry, displayName: string): ReadonlyArray<string> {
  const value = COMPARISON_VALUE
  const totals = stateTotals(value)
  const mine = totals.find((t) => t.state === entry.state) ?? {
    state: entry.state,
    male: chargesFor(entry, 'male', value).total,
    female: chargesFor(entry, 'female', value).total,
  }
  const average = totals.reduce((sum, t) => sum + t.male, 0) / totals.length
  const diff = mine.male - average
  const cheapest = totals[totals.length - 1]
  const dearest = totals[0]
  const out: Array<string> = []

  const higher = totals.filter((t) => t.male > mine.male).length
  const same = totals.filter((t) => t.male === mine.male && t.state !== mine.state).length
  const position =
    higher === 0 && same === 0
      ? `That is the highest of the ${totals.length} states and union territories on this site`
      : `Of the other ${totals.length - 1} states and union territories on this site, ${higher} charge more${same > 0 ? ` and ${same} charge the same` : ''}`
  out.push(
    `On a ${valueLabel(value)} home bought by a man, stamp duty and registration in ${displayName} come to ${inr(mine.male)}. ${position}, and the total sits ${inr(Math.abs(diff))} ${diff >= 0 ? 'above' : 'below'} the average of ${inr(average)}, in a range that runs from ${inr(cheapest.male)} in ${cheapest.state} to ${inr(dearest.male)} in ${dearest.state}.`,
  )

  const saving = mine.male - mine.female
  const joint = entry.default.joint
  const jointNote =
    joint === entry.default.female
      ? `Joint male-female ownership pays the women's rate of ${joint}%.`
      : joint === entry.default.male
        ? `Joint male-female ownership pays the full ${joint}%.`
        : `Joint male-female ownership pays ${joint}%, between the two.`
  if (saving > 0) {
    const big = chargesFor(entry, 'male', 10_000_000).total - chargesFor(entry, 'female', 10_000_000).total
    out.push(
      `Registering the property in a woman's name saves ${inr(saving)} on a ${valueLabel(value)} home in ${displayName}, and ${inr(big)} on ${valueLabel(10_000_000)}, at the rates on this page. ${jointNote}`,
    )
  } else if (entry.state === 'Uttarakhand') {
    const small = 2_000_000
    const smallSaving = chargesFor(entry, 'male', small).stampDuty - chargesFor(entry, 'female', small).stampDuty
    out.push(
      `Women pay ${entry.default.female}% only on property valued up to ${valueLabel(UTTARAKHAND_WOMEN_LIMIT)}, so at ${valueLabel(value)} they pay the same ${entry.default.male}% as men. On a ${valueLabel(small)} home the women's rate saves ${inr(smallSaving)} in stamp duty.`,
    )
  } else {
    out.push(
      `${displayName} charges women the same as men at ${valueLabel(value)}, so putting the property in a woman's name does not reduce stamp duty here. ${womenConcessionStates(value).length} of the ${totals.length} states on this site do offer a lower rate for women.`,
    )
  }

  if (entry.state === 'Karnataka') {
    const rows = [2_000_000, 3_000_000].map((v) => {
      const c = chargesFor(entry, 'male', v)
      return `${inr(c.stampDuty)} stamp duty on ${valueLabel(v)} (${rateForValue(entry, v).male}%)`
    })
    out.push(
      `Karnataka's rate steps down for cheaper property: ${rows.join(' and ')}, against ${entry.default.male}% above ${valueLabel(KARNATAKA_SLABS[1].upTo)}. Registration stays at ${entry.default.registration}%.`,
    )
  }

  const cap = entry.default.registrationCap
  if (cap) {
    const uncapped = (10_000_000 * entry.default.registration) / 100
    out.push(
      `Registration is capped at ${inr(cap)}, so on a ${valueLabel(10_000_000)} purchase you pay ${inr(cap)} instead of ${inr(uncapped)} (${entry.default.registration}% of the value). The bigger the purchase, the more the cap saves.`,
    )
  }

  const differ = citiesWithDifferentRates(entry)
  if (differ.length > 0) {
    out.push(
      ...differ.map((c) => {
        const cityTotal = calculateStampDuty({ propertyValue: value, rate: c.rates, gender: 'male', loanLtvPercent: 0 })
          .totalGovernmentCharges
        const gap = cityTotal - mine.male
        return `${c.city} uses its own rate of ${c.rates.male}% for men and ${c.rates.female}% for women${c.rates.note ? ` (${c.rates.note.replace(/\.$/, '')})` : ''}, so a ${valueLabel(value)} home there costs ${inr(cityTotal)} in government charges for a male buyer, ${inr(Math.abs(gap))} ${gap >= 0 ? 'more' : 'less'} than the state default.`
      }),
    )
  }

  if (entry.state === 'Chhattisgarh') {
    const reg = chargesFor(entry, 'female', value).registration
    out.push(
      `If the FY 2026–27 50% registration fee reduction for women applies to your deed, a woman buying a ${valueLabel(value)} home would pay ${inr(reg / 2)} in registration instead of ${inr(reg)}. The figures above do not include it, so confirm it at the sub-registrar.`,
    )
  }

  return out
}
