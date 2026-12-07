import { STAMP_DUTY, type StateEntry } from './stamp-duty-rates'
import type { FaqItem } from '#/lib/seo'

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
  /** Published sources the rates were checked against, shown on the page. */
  rateSources?: ReadonlyArray<{ label: string; url: string }>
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
      'Karnataka uses a slab-based rate: 2% for properties below ₹21 lakh, 3% between ₹21–45 lakh, and 5% above ₹45 lakh. There is no gender-based concession in Karnataka — male and female buyers pay the same rate.',
      'BBMP areas of Bangalore and major urban cities are subject to the full slab rate plus a 1% registration fee.',
    ],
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
      'Uttar Pradesh offers a flat ₹10,000 rebate for female buyers, which translates to a roughly 1% concession on properties below ₹10 lakh and a smaller percentage above. This is in addition to the lower 6% rate (vs 7% for male buyers).',
      'Noida, Greater Noida, and Ghaziabad fall under the standard UP rate of 7%/6% + 1% registration.',
    ],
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
      'Haryana caps registration charges at ₹50,000 in urban areas, regardless of property value. This makes large transactions in Gurgaon and Faridabad significantly cheaper than other tier-1 markets where registration scales with value.',
      'Female buyers get a 2% concession (5% vs 7% for males).',
    ],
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
      'Uttarakhand charges 5% stamp duty for men and for joint male-female ownership. Women get a 25% concession (3.75%) on property valued up to ₹25 lakh; above ₹25 lakh the standard 5% applies.',
      'The registration fee is 2% of the property value, capped at ₹25,000. Dehradun, Haridwar, Rishikesh and Haldwani follow the same statewide rates.',
    ],
    rateSources: [
      {
        label: 'HomeFirst — Uttarakhand stamp duty (Aug 2026)',
        url: 'https://homefirstindia.com/blog/article/stamp-duty-registration-charges-in-uttarakhand/',
      },
    ],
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
      'Chhattisgarh charges 5% stamp duty for men and 4% for women and joint male-female buyers. The 4% registration fee is high compared with most states, so the total is 9% for men and 8% for women.',
      'From FY 2026–27, property registered in a woman’s name gets a 50% reduction in the registration fee. Confirm on the state NGDRS portal or with the sub-registrar before registration.',
    ],
    rateSources: [
      {
        label: 'HomeFirst — Chhattisgarh stamp duty (Aug 2026)',
        url: 'https://homefirstindia.com/blog/article/stamp-duty-registration-charges-in-chhattisgarh/',
      },
    ],
  },
]

export const STATE_BY_SLUG = new Map(STATE_CONTENT.map((s) => [s.slug, s]))

export function getStateEntry(stateName: string): StateEntry | undefined {
  return STAMP_DUTY.find((s) => s.state === stateName)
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

  const title = hasConcession
    ? `Stamp Duty in ${name} 2026: ${r.male}%, ${r.female}% for Women + ${r.registration}% Registration · Plotr Ai`
    : `Stamp Duty and Registration Charges in ${name} 2026: ${r.male}% + ${r.registration}% · Plotr Ai`

  const rates = hasConcession
    ? `${r.male}% for men and ${r.female}% for women`
    : `${r.male}% for both men and women`
  const description = `Stamp duty in ${name} in 2026 is ${rates}, plus ${r.registration}% registration charges. See joint-owner and city-wise rates, how the sale deed value is taxed, and a free calculator.`

  return { title, description }
}

export function buildStateFaqs(content: StateContent): ReadonlyArray<FaqItem> {
  const entry = getStateEntry(content.state)
  if (!entry) return []
  const r = entry.default
  const womenSavings = r.male - r.female
  const cityList =
    entry.cities && entry.cities.length > 0
      ? entry.cities.map((c) => c.city).join(', ')
      : null

  const faqs: Array<FaqItem> = [
    {
      q: `What are the stamp duty and registration charges in ${content.displayName} in 2026?`,
      a: `In ${content.displayName}, male buyers pay ${r.male}% stamp duty + ${r.registration}% registration. Female buyers pay ${r.female}% stamp duty + ${r.registration}% registration. ${r.note ?? ''} Total transaction cost is ${(r.male + r.registration).toFixed(2)}% for male buyers and ${(r.female + r.registration).toFixed(2)}% for female buyers.`,
    },
    {
      q: `What is the stamp duty for women in ${content.displayName}?`,
      a:
        womenSavings > 0
          ? `Yes, female buyers in ${content.displayName} get a ${womenSavings.toFixed(2)}% stamp duty concession (${r.female}% vs ${r.male}% for males). This discount usually applies when the property is registered in a woman's name or jointly with a woman as the primary owner.`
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
      a: `For a ₹1 crore flat in ${content.displayName}, a male buyer pays ₹${(100 * r.male / 100).toLocaleString('en-IN')} lakh stamp duty + ₹${(100 * r.registration / 100).toLocaleString('en-IN')} lakh registration = ₹${((100 * (r.male + r.registration)) / 100).toLocaleString('en-IN')} lakh total. A female buyer pays ₹${((100 * (r.female + r.registration)) / 100).toLocaleString('en-IN')} lakh, saving about ₹${((100 * womenSavings) / 100).toFixed(1)} lakh where a concession applies.`,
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
