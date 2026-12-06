import { STAMP_DUTY } from './stamp-duty-rates'
import type { StampDutyRate, StateEntry } from './stamp-duty-rates'
import {
  UP_WOMEN_LIMIT,
  UTTARAKHAND_WOMEN_LIMIT,
  calculateStampDuty,
  rateForValue,
} from '#/lib/stamp-duty'
import type { StampDutyGender } from '#/lib/stamp-duty'

/**
 * Worked rupee examples and cross-state comparisons for the stamp duty pages and guides.
 * Every figure goes through calculateStampDuty with the state name, so value-dependent rules
 * (the UP ₹1 crore limit, the Uttarakhand ₹25 lakh band, the Chhattisgarh women's registration
 * rebate, registration caps) come from src/lib/stamp-duty.ts, the same code the calculators use.
 */

/** Property values used in worked examples, in rupees. */
export const EXAMPLE_VALUES: ReadonlyArray<number> = [5_000_000, 7_500_000, 10_000_000]

/** Value used for the cross-state comparison. */
export const COMPARISON_VALUE = 5_000_000

export interface Charges {
  stampDuty: number
  registration: number
  total: number
}

/** Charges for a buyer in a state; pass `rate` to use a city row instead of the state default. */
export function chargesFor(
  entry: StateEntry,
  gender: StampDutyGender,
  value: number,
  rate: StampDutyRate = entry.default,
): Charges {
  const result = calculateStampDuty({
    propertyValue: value,
    rate,
    gender,
    loanLtvPercent: 0,
    state: entry.state,
  })
  return {
    stampDuty: result.stampDutyAmount,
    registration: result.registrationAmount,
    total: result.totalGovernmentCharges,
  }
}

/** Effective rate at a value, for quoting percentages next to the rupee figures. */
export function effectiveRate(entry: StateEntry, value: number, rate: StampDutyRate = entry.default) {
  return rateForValue(entry.state, rate, value)
}

/** Percentages as people write them: "6.8%", "5%". */
export function pct(n: number) {
  return `${Number(n.toFixed(2))}%`
}

/**
 * One sentence on the state rule behind a figure, for pages that quote a single plot value (the city
 * construction pages). Empty for states with flat rates.
 */
export function stateRuleNote(state: string) {
  switch (state) {
    case 'Uttar Pradesh':
      return ` The women's rate applies up to ${valueLabel(UP_WOMEN_LIMIT)}; whether joint ownership with a man qualifies is decided at the sub-registrar office, so check before you register.`
    case 'Uttarakhand':
      return ` Women pay the lower rate on the first ${valueLabel(UTTARAKHAND_WOMEN_LIMIT)} only, and can use the concession twice in a lifetime.`
    case 'Chhattisgarh':
      return ' A woman buying in her sole name pays half the registration fee from FY 2026–27, which the women’s figure includes. Joint ownership treatment not confirmed; ask the sub-registrar.'
    case 'Karnataka':
      return ' Reduced rates for first registration of new apartments may also apply; confirm on the Kaveri portal.'
    default:
      return ''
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

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

export interface StateTotal {
  state: string
  male: number
  female: number
}

/** Government charges on the same property in every state, highest first for male buyers. */
export function stateTotals(value = COMPARISON_VALUE): ReadonlyArray<StateTotal> {
  return STAMP_DUTY.map((entry) => ({
    state: entry.state,
    male: Math.round(chargesFor(entry, 'male', value).total),
    female: Math.round(chargesFor(entry, 'female', value).total),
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

/** The states just above and below this one in the ranking, skipping ties. */
function neighbours(totals: ReadonlyArray<StateTotal>, mine: StateTotal) {
  const above = [...totals].reverse().find((t) => t.male > mine.male)
  const below = totals.find((t) => t.male < mine.male)
  return { above, below }
}

/**
 * Paragraphs unique to one state: where it sits among the states we track and which states sit
 * either side of it, what a woman buyer saves in rupees, where its cities differ and how caps and
 * slabs change the maths.
 */
export function buildStateInsights(entry: StateEntry, displayName: string): ReadonlyArray<string> {
  const value = COMPARISON_VALUE
  const totals = stateTotals(value)
  const mine = totals.find((t) => t.state === entry.state) ?? {
    state: entry.state,
    male: Math.round(chargesFor(entry, 'male', value).total),
    female: Math.round(chargesFor(entry, 'female', value).total),
  }
  const average = totals.reduce((sum, t) => sum + t.male, 0) / totals.length
  const diff = mine.male - average
  const out: Array<string> = []

  const higher = totals.filter((t) => t.male > mine.male).length
  const same = totals.filter((t) => t.male === mine.male && t.state !== mine.state)
  const { above, below } = neighbours(totals, mine)
  const others = totals.length - 1
  const position =
    higher === 0 && same.length === 0
      ? `That is the highest of the ${totals.length} states and union territories on this site`
      : below === undefined && same.length === 0
        ? `That is the lowest of the ${totals.length} states and union territories on this site`
        : `Of the other ${others} states and union territories on this site, ${plural(higher, 'charges', 'charge')} more${
            same.length > 0 ? ` and ${plural(same.length, 'charges', 'charge')} the same (${same.map((t) => t.state).join(', ')})` : ''
          }`
  const around = [
    above ? `${above.state} is the next step up at ${inr(above.male)}` : null,
    below ? `${below.state} the next step down at ${inr(below.male)}` : null,
  ].filter(Boolean)
  out.push(
    `On a ${valueLabel(value)} home bought by a man, stamp duty and registration in ${displayName} come to ${inr(mine.male)}. ${position}. The total is ${inr(Math.abs(diff))} ${diff >= 0 ? 'above' : 'below'} the average of ${inr(average)}${around.length > 0 ? `; ${around.join(', and ')}` : ''}.`,
  )

  const saving = mine.male - mine.female
  const r = effectiveRate(entry, value)
  const jointNote =
    r.joint === r.female
      ? `Joint male-female ownership pays the women's rate of ${pct(r.joint)}.`
      : r.joint === r.male
        ? `Joint male-female ownership pays the full ${pct(r.joint)}.`
        : `Joint male-female ownership pays ${pct(r.joint)}, between the two.`
  if (saving > 0) {
    const big = chargesFor(entry, 'male', 10_000_000).total - chargesFor(entry, 'female', 10_000_000).total
    out.push(
      `Registering the property in a woman's name saves ${inr(saving)} on a ${valueLabel(value)} home in ${displayName}, and ${inr(big)} on ${valueLabel(10_000_000)}, at the rates on this page. ${jointNote}`,
    )
  } else {
    out.push(
      `${displayName} charges women the same as men at ${valueLabel(value)}, so putting the property in a woman's name does not reduce stamp duty here. ${womenConcessionStates(value).length} of the ${totals.length} states on this site do offer a lower rate for women.`,
    )
  }

  if (entry.state === 'Uttar Pradesh') {
    const pricey = 15_000_000
    out.push(
      `The women's rate of ${pct(entry.default.female)} applies to property worth up to ${valueLabel(UP_WOMEN_LIMIT)}. Above that, this page uses the full ${pct(entry.default.male)}, so a woman buying a ${valueLabel(pricey)} home is shown paying ${inr(chargesFor(entry, 'female', pricey).stampDuty)} in stamp duty, the same as a man. Whether joint ownership with a man qualifies, and how property above ${valueLabel(UP_WOMEN_LIMIT)} is treated, is decided at the sub-registrar office. Check before you register.`,
    )
  }

  if (entry.state === 'Uttarakhand') {
    const female = chargesFor(entry, 'female', value).stampDuty
    out.push(
      `Women pay ${pct(entry.default.female)} on the first ${valueLabel(UTTARAKHAND_WOMEN_LIMIT)} of the value and ${pct(entry.default.male)} on the rest, so on a ${valueLabel(value)} home a woman pays ${inr(female)} in stamp duty, ${pct(effectiveRate(entry, value).female)} of the value. A woman can use this concession twice in her lifetime.`,
    )
  }

  if (entry.state === 'Karnataka') {
    const reg = chargesFor(entry, 'male', value).registration
    out.push(
      `Registration in Karnataka went up to ${pct(entry.default.registration)} on 31 Aug 2025 (it was 1%), so the fee on a ${valueLabel(value)} home is now ${inr(reg)}, against ${inr(value / 100)} before. Reduced rates of 2% (under ₹20 lakh) and 3% (up to ₹45 lakh) were brought in for first registration of apartments in 2020–21. Confirm on the Kaveri portal that they still apply; the figures on this page use ${pct(entry.default.male)}.`,
    )
  }

  const cap = entry.default.registrationCap
  if (cap) {
    const uncapped = (10_000_000 * entry.default.registration) / 100
    out.push(
      entry.state === 'Haryana'
        ? `Registration in ${displayName} is a fixed fee by value bracket that tops out at ${inr(cap)}, statewide. We estimate it as ${pct(entry.default.registration)} of the value up to that cap, so on a ${valueLabel(10_000_000)} purchase you pay ${inr(cap)} instead of ${inr(uncapped)}. The bigger the purchase, the more the cap saves.`
        : `Registration is capped at ${inr(cap)}, so on a ${valueLabel(10_000_000)} purchase you pay ${inr(cap)} instead of ${inr(uncapped)} (${pct(entry.default.registration)} of the value). The bigger the purchase, the more the cap saves.`,
    )
  }

  const differ = citiesWithDifferentRates(entry)
  if (differ.length > 0) {
    out.push(
      ...differ.map((c) => {
        const cityTotal = chargesFor(entry, 'male', value, c.rates).total
        const gap = cityTotal - mine.male
        return `${c.city} uses its own rate of ${pct(c.rates.male)} for men and ${pct(c.rates.female)} for women${c.rates.note ? ` (${c.rates.note.replace(/\.$/, '')})` : ''}, so a ${valueLabel(value)} home there costs ${inr(cityTotal)} in government charges for a male buyer, ${inr(Math.abs(gap))} ${gap >= 0 ? 'more' : 'less'} than the state default.`
      }),
    )
  }

  if (entry.state === 'Chhattisgarh') {
    const female = chargesFor(entry, 'female', value).registration
    const joint = chargesFor(entry, 'joint', value).registration
    out.push(
      `From FY 2026–27 a woman buying in her sole name gets 50% off the registration fee, so on a ${valueLabel(value)} home she pays ${inr(female)} in registration instead of ${inr(joint)}. The figures on this page include it. Joint ownership treatment not confirmed; ask the sub-registrar. This page charges joint buyers the full fee.`,
    )
  }

  return out
}
