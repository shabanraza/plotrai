/**
 * Indian state-wise stamp duty + registration rates.
 *
 * Rates as of 2026-Q2, sourced from each state's Inspector General of Registration (IGR) portal.
 * Rates change frequently — refresh quarterly. Always cross-check the IGR portal for the
 * latest before legal documents.
 */

export interface StampDutyRate {
  /** % stamp duty for male buyer / individual */
  male: number
  /** % stamp duty for female buyer */
  female: number
  /** % stamp duty for joint owners (typically male+female) */
  joint: number
  /** % registration charges */
  registration: number
  /** Flat-fee cap on registration, if any (₹) */
  registrationCap?: number
  /** Free-text note shown to user */
  note?: string
}

export interface RegionEntry {
  /** Display label */
  city: string
  rates: StampDutyRate
}

export interface StateEntry {
  state: string
  /** Default rate when no city is selected */
  default: StampDutyRate
  /** Optional city-level overrides (Mumbai differs from rest of MH, etc.) */
  cities?: ReadonlyArray<RegionEntry>
}

export const STAMP_DUTY: ReadonlyArray<StateEntry> = [
  {
    state: 'Maharashtra',
    default: {
      male: 6,
      female: 5,
      joint: 5.5,
      registration: 1,
      note: 'Includes 1% metro cess.',
    },
    cities: [
      {
        city: 'Mumbai',
        rates: {
          male: 6,
          female: 5,
          joint: 5.5,
          registration: 1,
          note: '1% metro cess included.',
        },
      },
      {
        city: 'Pune',
        rates: {
          male: 7,
          female: 6,
          joint: 6.5,
          registration: 1,
          note: '1% LBT + 1% metro cess.',
        },
      },
      {
        city: 'Nagpur',
        rates: { male: 6, female: 5, joint: 5.5, registration: 1 },
      },
      {
        city: 'Nashik',
        rates: { male: 6, female: 5, joint: 5.5, registration: 1 },
      },
    ],
  },
  {
    state: 'Karnataka',
    default: {
      male: 5,
      female: 5,
      joint: 5,
      registration: 2,
      note: 'Registration is 2% from 31 Aug 2025 (was 1%). Reduced rates of 2% (under ₹20 lakh) and 3% (up to ₹45 lakh) were brought in for first registration of apartments in 2020–21. Confirm on the Kaveri portal that they still apply.',
    },
    cities: [
      {
        city: 'Bangalore',
        rates: { male: 5, female: 5, joint: 5, registration: 2 },
      },
      {
        city: 'Mysore',
        rates: { male: 5, female: 5, joint: 5, registration: 2 },
      },
      {
        city: 'Mangalore',
        rates: { male: 5, female: 5, joint: 5, registration: 2 },
      },
    ],
  },
  {
    state: 'Delhi (NCT)',
    default: { male: 6, female: 4, joint: 5, registration: 1 },
  },
  {
    state: 'Tamil Nadu',
    default: { male: 7, female: 7, joint: 7, registration: 4 },
    cities: [
      {
        city: 'Chennai',
        rates: { male: 7, female: 7, joint: 7, registration: 4 },
      },
      {
        city: 'Coimbatore',
        rates: { male: 7, female: 7, joint: 7, registration: 4 },
      },
    ],
  },
  {
    state: 'Telangana',
    default: { male: 4, female: 4, joint: 4, registration: 0.5 },
    cities: [
      {
        city: 'Hyderabad',
        rates: { male: 4, female: 4, joint: 4, registration: 0.5 },
      },
    ],
  },
  {
    state: 'Uttar Pradesh',
    default: {
      male: 7,
      female: 6,
      joint: 7,
      registration: 1,
      note: 'Women buyers get 1% off stamp duty on property worth up to ₹1 crore (UP cabinet decision, July 2025). Whether joint ownership with a man qualifies, and how property above ₹1 crore is treated, is decided at the sub-registrar office. Check before you register.',
    },
    cities: [
      {
        city: 'Lucknow',
        rates: { male: 7, female: 6, joint: 7, registration: 1 },
      },
      {
        city: 'Noida',
        rates: { male: 7, female: 6, joint: 7, registration: 1 },
      },
      {
        city: 'Greater Noida',
        rates: { male: 7, female: 6, joint: 7, registration: 1 },
      },
      {
        city: 'Ghaziabad',
        rates: { male: 7, female: 6, joint: 7, registration: 1 },
      },
    ],
  },
  {
    state: 'West Bengal',
    default: {
      male: 6,
      female: 5,
      joint: 5.5,
      registration: 1,
      note: '6%/5% urban; 5%/4% rural. Uses urban rates by default.',
    },
    cities: [
      {
        city: 'Kolkata',
        rates: { male: 6, female: 5, joint: 5.5, registration: 1 },
      },
    ],
  },
  {
    state: 'Gujarat',
    default: {
      male: 4.9,
      female: 4.9,
      joint: 4.9,
      registration: 1,
      note: 'No gender concession.',
    },
    cities: [
      {
        city: 'Ahmedabad',
        rates: { male: 4.9, female: 4.9, joint: 4.9, registration: 1 },
      },
      {
        city: 'Surat',
        rates: { male: 4.9, female: 4.9, joint: 4.9, registration: 1 },
      },
    ],
  },
  {
    state: 'Rajasthan',
    default: { male: 6, female: 5, joint: 5.5, registration: 1 },
    cities: [
      {
        city: 'Jaipur',
        rates: { male: 6, female: 5, joint: 5.5, registration: 1 },
      },
    ],
  },
  {
    state: 'Punjab',
    default: { male: 7, female: 5, joint: 6, registration: 1 },
  },
  {
    state: 'Haryana',
    default: {
      male: 7,
      female: 5,
      joint: 6,
      registration: 1,
      registrationCap: 50000,
      note: 'Urban rates shown. Rural rates are 5% for men, 3% for women and 4% joint. Registration is a fixed fee by value bracket, up to ₹50,000; estimated here as 1% capped at ₹50,000.',
    },
    cities: [
      {
        city: 'Gurgaon',
        rates: {
          male: 7,
          female: 5,
          joint: 6,
          registration: 1,
          registrationCap: 50000,
        },
      },
      {
        city: 'Faridabad',
        rates: {
          male: 7,
          female: 5,
          joint: 6,
          registration: 1,
          registrationCap: 50000,
        },
      },
    ],
  },
  {
    state: 'Madhya Pradesh',
    default: { male: 7.5, female: 7.5, joint: 7.5, registration: 3 },
  },
  {
    state: 'Kerala',
    default: {
      male: 8,
      female: 8,
      joint: 8,
      registration: 2,
      note: 'No gender concession.',
    },
  },
  {
    state: 'Odisha',
    default: { male: 5, female: 4, joint: 4.5, registration: 2 },
  },
  {
    state: 'Andhra Pradesh',
    default: { male: 5, female: 5, joint: 5, registration: 1 },
  },
  {
    state: 'Bihar',
    default: { male: 6, female: 5.7, joint: 5.85, registration: 2 },
  },
  {
    state: 'Chandigarh (UT)',
    default: { male: 5, female: 4, joint: 4.5, registration: 1 },
  },
  // Verified Dec 2026 against the department's notifications — see rateSources in
  // state-stamp-duty-content.ts.
  {
    state: 'Uttarakhand',
    default: {
      male: 5,
      female: 3.75,
      joint: 5,
      registration: 2,
      registrationCap: 50000,
      note: 'Women pay 3.75% on the first ₹25 lakh of value and 5% on the rest; the concession can be used twice in a lifetime. Registration is 2%, capped at ₹50,000 (raised from ₹25,000 on 16 Nov 2025).',
    },
  },
  {
    state: 'Jharkhand',
    default: {
      male: 4,
      female: 4,
      joint: 4,
      registration: 3,
      note: 'The earlier stamp duty waiver for women was rolled back in 2020; all buyers now pay the same rate.',
    },
  },
  {
    state: 'Jammu & Kashmir (UT)',
    default: {
      male: 7,
      female: 3,
      joint: 5,
      registration: 1.2,
      note: 'The 1.2% registration fee applies to sale deeds.',
    },
  },
  {
    state: 'Chhattisgarh',
    default: {
      male: 5,
      female: 4,
      joint: 4,
      registration: 4,
      note: 'From FY 2026–27 a woman sole buyer gets 50% off the registration fee (included in our rupee totals). Joint ownership treatment not confirmed; ask the sub-registrar.',
    },
  },
]

export const STAMP_DUTY_LAST_UPDATED = '2026-Q2'

export const STAMP_DUTY_SOURCE_URLS = [
  'https://igrmaharashtra.gov.in/Home',
  'https://mcdonline.nic.in/ptrmcd/web/citizen/property/propertyTaxCalculatorSearchByUpic',
] as const

export const STAMP_DUTY_ESTIMATE_NOTE =
  'Rates are source-audited planning values. Final duty can vary by city category, local cess, agreement type, market value, and current state notification.'
