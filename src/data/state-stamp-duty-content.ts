import { STAMP_DUTY, type StateEntry } from './stamp-duty-rates'
import { buildStateInsights as insightsFor, chargesFor, inr } from './stamp-duty-insights'
import type { FaqItem } from '#/lib/seo'
import { registrationPercentFor } from '#/lib/stamp-duty'

/**
 * Programmatic SEO content for state-level stamp-duty pages.
 *
 * Each state gets a stable slug (used in the URL) and a curated
 * IGR portal link. FAQs are state-aware — they interpolate the
 * actual rate, female concession, and registration values so each
 * page has substantive unique content (not just templated boilerplate).
 */

export interface StateContent {
  slug: string
  state: string
  /** Display name used in titles and headlines */
  displayName: string
  /** State Inspector-General-of-Registration portal */
  igrPortal?: { label: string; url: string }
  /** State-specific extra context paragraphs */
  extraContext?: ReadonlyArray<string>
  /** Published sources the rates were checked against, shown on the page (url omitted when none is public). */
  rateSources?: ReadonlyArray<{ label: string; url?: string }>
  /** When the rates and rules were last verified against those sources, shown in the footnote. */
  lastVerified?: string
}

export const STATE_CONTENT: ReadonlyArray<StateContent> = [
  {
    slug: 'maharashtra',
    state: 'Maharashtra',
    displayName: 'Maharashtra',
    igrPortal: { label: 'IGR Maharashtra', url: 'https://igrmaharashtra.gov.in' },
    extraContext: [
      'Maharashtra applies an additional 1% metro cess on top of the base stamp duty within Mumbai, Pune, Nagpur, Nashik, and Thane municipal limits — this brings the effective rate to 6% for male buyers and 5% for female buyers in these zones.',
      'Pune additionally levies 1% Local Body Tax (LBT), making Pune the highest-stamp-duty city in Maharashtra at 7% for male buyers.',
    ],
  },
  {
    slug: 'karnataka',
    state: 'Karnataka',
    displayName: 'Karnataka',
    igrPortal: {
      label: 'Kaveri Online Services (IGR Karnataka)',
      url: 'https://kaverionline.karnataka.gov.in',
    },
    extraContext: [
      'Karnataka charges 5% stamp duty and, from 31 Aug 2025, a 2% registration fee (it was 1%). There is no concession for women: men, women and joint buyers pay the same rate.',
      'Reduced rates of 2% (under ₹20 lakh) and 3% (up to ₹45 lakh) were brought in for first registration of apartments in 2020–21. Confirm on the Kaveri portal that they still apply. The figures on this page use the 5% rate.',
    ],
    lastVerified: 'Dec 2026',
  },
  {
    slug: 'delhi',
    state: 'Delhi (NCT)',
    displayName: 'Delhi NCT',
    igrPortal: { label: 'Delhi Revenue Department', url: 'https://doris.delhigovt.nic.in' },
    extraContext: [
      'Delhi offers one of the highest female-buyer concessions in India — 4% vs 6% for male buyers, a flat 2% rebate. Joint registration with a woman as primary owner gets the female rate.',
      'Delhi also charges a 1% registration fee on top of the stamp duty, payable at the sub-registrar office.',
    ],
  },
  {
    slug: 'tamil-nadu',
    state: 'Tamil Nadu',
    displayName: 'Tamil Nadu',
    igrPortal: { label: 'TNREGINET', url: 'https://tnreginet.gov.in' },
    extraContext: [
      'Tamil Nadu has India\'s highest combined registration charge at 4%, on top of 7% stamp duty — making Chennai\'s effective transaction cost 11% of property value. There is no gender-based concession.',
      'Coimbatore, Madurai, and Trichy follow the same statewide rate of 7% + 4%.',
    ],
  },
  {
    slug: 'telangana',
    state: 'Telangana',
    displayName: 'Telangana',
    igrPortal: { label: 'Registration & Stamps Department', url: 'https://registration.telangana.gov.in' },
    extraContext: [
      'Telangana has one of the lowest stamp duty rates in India at 4% (no gender concession), with 0.5% registration. This makes Hyderabad among the cheapest tier-1 cities for property registration nationwide.',
    ],
  },
  {
    slug: 'uttar-pradesh',
    state: 'Uttar Pradesh',
    displayName: 'Uttar Pradesh',
    igrPortal: { label: 'IGRSUP', url: 'https://igrsup.gov.in' },
    extraContext: [
      'Women buyers get 1% off stamp duty on property worth up to ₹1 crore (UP cabinet decision, July 2025), so a woman buying in her own name pays 6% instead of 7%. Whether joint ownership with a man qualifies, and how property above ₹1 crore is treated, is decided at the sub-registrar office. Check before you register. This page uses 7% for joint buyers and for women above ₹1 crore.',
      'Lucknow, Noida, Greater Noida and Ghaziabad follow the standard UP rates, with a 1% registration fee and no cap.',
    ],
    rateSources: [
      {
        label: 'All India Radio News: UP cabinet approves 1% stamp duty exemption for women on property up to ₹1 crore (22 Jul 2025)',
        url: 'https://www.newsonair.gov.in/up-cabinet-approves-1-stamp-duty-exemption-for-women-on-property-worth-up-to-1-crore-rupees',
      },
    ],
    lastVerified: 'Dec 2026',
  },
  {
    slug: 'west-bengal',
    state: 'West Bengal',
    displayName: 'West Bengal',
    igrPortal: { label: 'IGR West Bengal', url: 'https://wbregistration.gov.in' },
    extraContext: [
      'West Bengal applies different rates for urban and rural properties: 6% (male)/5% (female) in urban areas, 5%/4% in rural. The calculator above defaults to urban rates — verify your property\'s zoning before final calculation.',
      'Kolkata Municipal Corporation areas use the urban rate.',
    ],
  },
  {
    slug: 'gujarat',
    state: 'Gujarat',
    displayName: 'Gujarat',
    igrPortal: { label: 'GARVI', url: 'https://garvi.gujarat.gov.in' },
    extraContext: [
      'Gujarat does not offer any gender-based concession — both male and female buyers pay the same 4.9% stamp duty + 1% registration. This is one of India\'s most uniform stamp-duty regimes.',
      'Ahmedabad, Surat, Vadodara, and Rajkot follow identical rates statewide.',
    ],
  },
  {
    slug: 'rajasthan',
    state: 'Rajasthan',
    displayName: 'Rajasthan',
    igrPortal: { label: 'IGRS Rajasthan', url: 'https://epanjiyan.rajasthan.gov.in' },
    extraContext: [
      'Rajasthan offers a 1% concession for female buyers (5% vs 6% for males). The state has consistent rates across major cities including Jaipur, Jodhpur, Udaipur, and Kota.',
    ],
  },
  {
    slug: 'punjab',
    state: 'Punjab',
    displayName: 'Punjab',
    igrPortal: { label: 'NGDRS Punjab', url: 'https://punjab.gov.in' },
    extraContext: [
      'Punjab offers a substantial 2% concession for female buyers — 5% vs 7% for male buyers. This is one of the largest gender-based rebates in India.',
    ],
  },
  {
    slug: 'haryana',
    state: 'Haryana',
    displayName: 'Haryana',
    igrPortal: { label: 'JAMABANDI Haryana', url: 'https://jamabandi.nic.in' },
    extraContext: [
      'In urban areas Haryana charges 7% stamp duty for men, 5% for women and 6% for joint buyers. In rural areas the rates are 5%, 3% and 4%. The figures on this page use the urban rates.',
      'The registration fee is a fixed amount by value bracket, topping out at ₹50,000 statewide, so large purchases in Gurgaon and Faridabad pay far less registration than in states where it scales with value. This page estimates it as 1% of the value, capped at ₹50,000.',
    ],
    rateSources: [
      {
        label: 'Haryana revenue department (2018 fee schedule) — rates as last published; verify on the e-GRAS portal.',
      },
    ],
    lastVerified: 'Dec 2026',
  },
  {
    slug: 'madhya-pradesh',
    state: 'Madhya Pradesh',
    displayName: 'Madhya Pradesh',
    igrPortal: { label: 'IGR MP / Sampada', url: 'https://www.mpigr.gov.in' },
    extraContext: [
      'Madhya Pradesh has India\'s highest combined transaction cost at 10.5% (7.5% stamp duty + 3% registration). No gender-based concession applies. Plan for this overhead when budgeting for property in Indore, Bhopal, or Jabalpur.',
    ],
  },
  {
    slug: 'kerala',
    state: 'Kerala',
    displayName: 'Kerala',
    igrPortal: { label: 'IGR Kerala', url: 'https://keralaregistration.gov.in' },
    extraContext: [
      'Kerala charges 8% stamp duty + 2% registration with no gender-based concession — making it one of the most expensive states for property registration. Cities like Kochi, Thiruvananthapuram, and Calicut all follow the same rate.',
    ],
  },
  {
    slug: 'odisha',
    state: 'Odisha',
    displayName: 'Odisha',
    igrPortal: { label: 'IGR Odisha', url: 'https://www.igrodisha.gov.in' },
    extraContext: [
      'Odisha offers a 1% female-buyer concession (4% vs 5% for males) and charges 2% registration. Bhubaneswar and Cuttack follow the same rate as the statewide default.',
    ],
  },
  {
    slug: 'andhra-pradesh',
    state: 'Andhra Pradesh',
    displayName: 'Andhra Pradesh',
    igrPortal: { label: 'IGRS Andhra Pradesh', url: 'https://registration.ap.gov.in' },
    extraContext: [
      'Andhra Pradesh charges 5% stamp duty + 1% registration with no gender concession. Vijayawada, Visakhapatnam, and Tirupati follow uniform rates statewide.',
    ],
  },
  {
    slug: 'bihar',
    state: 'Bihar',
    displayName: 'Bihar',
    igrPortal: { label: 'Bhumi Jankari Bihar', url: 'http://bhumijankari.bihar.gov.in' },
    extraContext: [
      'Bihar offers a small female-buyer concession (5.7% vs 6% for males) and charges 2% registration. Patna, Gaya, and Muzaffarpur follow uniform statewide rates.',
    ],
  },
  {
    slug: 'chandigarh',
    state: 'Chandigarh (UT)',
    displayName: 'Chandigarh',
    igrPortal: { label: 'Chandigarh Estate Office', url: 'https://chandigarh.gov.in' },
    extraContext: [
      'As a Union Territory, Chandigarh offers a 1% female-buyer concession (4% vs 5% for males). Combined transaction cost is among the lowest in north India at 6%.',
    ],
  },
  {
    slug: 'uttarakhand',
    state: 'Uttarakhand',
    displayName: 'Uttarakhand',
    igrPortal: {
      label: 'Uttarakhand Stamps & Registration',
      url: 'https://registration.uk.gov.in',
    },
    extraContext: [
      'Uttarakhand charges 5% stamp duty for men and for joint male-female ownership. Women pay 3.75% on the first ₹25 lakh of the value and 5% on the rest, and a woman can use this concession twice in her lifetime.',
      'The registration fee is 2% of the property value, capped at ₹50,000 (raised from ₹25,000 by the 16 Nov 2025 notification). Dehradun, Haridwar, Rishikesh and Haldwani follow the same statewide rates.',
    ],
    rateSources: [
      {
        label: 'Uttarakhand Stamp and Registration Department — notifications of 31 Jul 2017 and 16 Nov 2025',
        url: 'https://registration.uk.gov.in/stampduty-registration-fee/',
      },
    ],
    lastVerified: 'Dec 2026',
  },
  {
    slug: 'jharkhand',
    state: 'Jharkhand',
    displayName: 'Jharkhand',
    extraContext: [
      'Jharkhand charges a flat 4% stamp duty and 3% registration fee for every buyer, so the government cost is 7% of the property value. Ranchi, Jamshedpur, Dhanbad and Bokaro follow the same rates.',
      'Jharkhand earlier waived stamp duty for women, but the waiver was rolled back in 2020. Women now pay the same 4% as men.',
    ],
    rateSources: [
      {
        label: 'Square Yards — Jharkhand stamp duty (Sep 2026)',
        url: 'https://squareyards.com/blog/stamp-duty-and-registration-charges-in-jharkhand',
      },
    ],
  },
  {
    slug: 'jammu-kashmir',
    state: 'Jammu & Kashmir (UT)',
    displayName: 'Jammu & Kashmir',
    igrPortal: { label: 'NGDRS Jammu & Kashmir', url: 'https://ngdrs.jk.gov.in' },
    extraContext: [
      'Jammu & Kashmir has one of the largest women’s concessions in India: women pay 3% stamp duty against 7% for men, and joint male-female purchases pay 5%.',
      'A 1.2% registration fee applies to sale deeds for all buyers, so the total government cost is 8.2% for men and 4.2% for women.',
    ],
    rateSources: [
      {
        label: 'Square Yards — J&K stamp duty (Aug 2026)',
        url: 'https://www.squareyards.com/blog/stamp-duty-and-registration-charges-in-jammu-and-kashmir',
      },
    ],
  },
  {
    slug: 'chhattisgarh',
    state: 'Chhattisgarh',
    displayName: 'Chhattisgarh',
    extraContext: [
      'Chhattisgarh charges 5% stamp duty for men and 4% for women and joint male-female buyers. The 4% registration fee is high compared with most states, so the total is 9% for men and 8% for joint buyers.',
      'From FY 2026–27 (cabinet decision of 15 Apr 2026), a woman buying in her sole name gets 50% off the registration fee, paying 2% instead of 4%, so her total is 6%. Joint ownership treatment not confirmed; ask the sub-registrar. The figures on this page include the reduction for women sole buyers only.',
    ],
    rateSources: [
      {
        label: 'HomeFirst — Chhattisgarh stamp duty (Aug 2026)',
        url: 'https://homefirstindia.com/blog/article/stamp-duty-registration-charges-in-chhattisgarh/',
      },
      { label: 'Chhattisgarh cabinet decision, 15 Apr 2026 (50% registration fee reduction for women)' },
    ],
    lastVerified: 'Dec 2026',
  },
]

export const STATE_BY_SLUG = new Map(STATE_CONTENT.map((s) => [s.slug, s]))

export function getStateEntry(stateName: string): StateEntry | undefined {
  return STAMP_DUTY.find((s) => s.state === stateName)
}

/** Computed, state-specific paragraphs (rank, women's saving in ₹, city differences, caps). */
export function buildStateInsights(content: StateContent): ReadonlyArray<string> {
  const entry = getStateEntry(content.state)
  return entry ? insightsFor(entry, content.displayName) : []
}

export function getAllStateSlugs(): ReadonlyArray<string> {
  return STATE_CONTENT.map((s) => s.slug)
}

/**
 * Generate state-aware FAQ items. Same templates across states but
 * the rate, concession, and IGR portal are interpolated so each page
 * has substantive unique copy.
 */
/**
 * Search title and description for a state page. Worded to match what people search for (GSC,
 * Nov 2026): "stamp duty in <state>", "stamp duty and registration charges in <state>" and
 * "... for female / ladies". Percentages only — rupee totals would be wrong where registration is
 * capped (Haryana, Uttarakhand).
 */
export function buildStateMeta(content: StateContent): { title: string; description: string } | null {
  const entry = getStateEntry(content.state)
  if (!entry) return null
  const r = entry.default
  const name = content.displayName
  const hasConcession = r.female < r.male
  const regMale = registrationPercentFor(entry.state, r, 'male')
  const regFemale = registrationPercentFor(entry.state, r, 'female')
  const sameRegistration = regMale === regFemale

  let title: string
  if (hasConcession) {
    // Where women also pay a different registration fee, one figure in the title would mislead.
    const registration = sameRegistration ? ` + ${regMale}% Registration` : ''
    title = `Stamp Duty in ${name} 2026: ${r.male}%, ${r.female}% for Women${registration} · Plotr Ai`
  } else {
    const registration = sameRegistration
      ? `${r.male}% + ${regMale}% Registration Charges`
      : `${r.male}%`
    title = `Stamp Duty in ${name} 2026: ${registration} · Plotr Ai`
  }

  const rates = hasConcession
    ? `${r.male}% for men and ${r.female}% for women`
    : `${r.male}% for both men and women`
  const registrationCharges = sameRegistration
    ? `${regMale}% registration charges`
    : `${regMale}% registration charges (${regFemale}% for women)`
  const description = `Stamp duty in ${name} in 2026 is ${rates}, plus ${registrationCharges}. Joint-owner and city-wise rates, sale deed rules and a free calculator.`

  return { title, description }
}

export function buildStateFaqs(content: StateContent): ReadonlyArray<FaqItem> {
  const entry = getStateEntry(content.state)
  if (!entry) return []
  const r = entry.default
  const womenSavings = r.male - r.female
  const regMale = registrationPercentFor(entry.state, r, 'male')
  const regFemale = registrationPercentFor(entry.state, r, 'female')
  const cityList =
    entry.cities && entry.cities.length > 0
      ? entry.cities.map((c) => c.city).join(', ')
      : null

  const faqs: Array<FaqItem> = [
    {
      q: `How much are stamp duty and registration charges on property in ${content.displayName} in 2026?`,
      a: `In ${content.displayName}, male buyers pay ${r.male}% stamp duty + ${regMale}% registration. Female buyers pay ${r.female}% stamp duty + ${regFemale}% registration. ${r.note ?? ''} Before any registration cap, the total is ${Number((r.male + regMale).toFixed(2))}% for male buyers and ${Number((r.female + regFemale).toFixed(2))}% for female buyers.`,
    },
    {
      q: `What is the stamp duty for women in ${content.displayName}?`,
      a:
        womenSavings > 0
          ? `Female buyers in ${content.displayName} pay ${r.female}% stamp duty against ${r.male}% for men, a ${Number(womenSavings.toFixed(2))}% concession, when the property is registered in a woman's name. Joint male-female ownership pays ${r.joint}% on this page.${r.note ? ` ${r.note}` : ''}`
          : `${content.displayName} does not have a separate stamp duty concession for female buyers; male and female buyers both pay ${r.male}%. Rules vary by state, so this is important to note for ${content.displayName}.`,
    },
    {
      q: `Is stamp duty in ${content.displayName} charged on the sale deed value or the circle rate?`,
      a: `Stamp duty in ${content.displayName} is charged on whichever is higher: the price written in the sale deed, or the government circle rate (ready reckoner or guideline value) for that locality. Declaring a price below the circle rate does not lower the duty.`,
    },
    {
      q: `What is the stamp duty on a jointly owned property in ${content.displayName}?`,
      a:
        r.joint === r.male
          ? `A property registered in joint names in ${content.displayName} pays the same ${r.male}% stamp duty as a single owner, plus ${r.registration}% registration.`
          : `A property registered jointly by a man and a woman in ${content.displayName} pays ${r.joint}% stamp duty, between the ${r.male}% rate for men and the ${r.female}% rate for women, plus ${r.registration}% registration.`,
    },
    {
      q: `Where can stamp duty be paid for ${content.displayName}?`,
      a: content.igrPortal
        ? `Stamp duty for ${content.displayName} can be paid online through ${content.igrPortal.label} (${content.igrPortal.url}). Print the e-stamp paper and submit it at the sub-registrar office during document registration. For in-person registration, contact the nearest sub-registrar office.`
        : `Stamp duty in ${content.displayName} can be deposited online through the state IGR portal or at the nearest sub-registrar office. E-stamp paper and online challan are generally accepted.`,
    },
    {
      q: `How much stamp duty applies on a ₹1 crore flat in ${content.displayName}?`,
      a: (() => {
        const male = chargesFor(entry, 'male', 10_000_000)
        const female = chargesFor(entry, 'female', 10_000_000)
        const saving = male.total - female.total
        return `For a ₹1 crore flat in ${content.displayName}, a male buyer pays ${inr(male.stampDuty)} stamp duty + ${inr(male.registration)} registration = ${inr(male.total)} total. A female buyer pays ${inr(female.total)}${saving > 0 ? `, saving ${inr(saving)}` : ', the same as a male buyer'}.`
      })(),
    },
    {
      q: `How much stamp duty applies on a ₹50 lakh home in ${content.displayName}?`,
      a: (() => {
        const male = chargesFor(entry, 'male', 5_000_000)
        const female = chargesFor(entry, 'female', 5_000_000)
        const joint = chargesFor(entry, 'joint', 5_000_000)
        return `On a ₹50 lakh home in ${content.displayName}, government charges are ${inr(male.total)} for a male buyer (${inr(male.stampDuty)} stamp duty + ${inr(male.registration)} registration), ${inr(female.total)} for a female buyer and ${inr(joint.total)} for joint male-female owners. This is cash on top of the property price; banks do not usually finance it.`
      })(),
    },
    {
      q: `When is stamp duty paid on under-construction property in ${content.displayName}?`,
      a: `For under-construction property in ${content.displayName}, stamp duty is paid when the sale agreement is registered, typically after 20-25% payment. An additional registration fee may apply when the final sale deed is executed at possession. The builder may also collect construction-linked GST (5%) separately; GST is not part of stamp duty.`,
    },
  ]

  if (cityList) {
    faqs.push({
      q: `Which cities in ${content.displayName} are covered by this calculator?`,
      a: `For ${content.displayName}, this calculator includes city-specific rates for ${cityList}. Rates for these cities can differ slightly from the state default, especially where metro cess applies. Select a city in the calculator to apply local rates.`,
    })
  }

  return faqs
}

/**
 * Sources for a state's stamp duty rates: the cited notifications where we have them, otherwise
 * an unlinked IGR attribution (shown without an Official badge because there is no link to check).
 */
export function stampDutySources(state: string): Array<{ label: string; url?: string }> {
  const cited = STATE_CONTENT.find((s) => s.state === state)?.rateSources
  if (cited?.length) return [...cited]
  return [{ label: `${state} Inspector General of Registration (IGR) rate notification` }]
}
