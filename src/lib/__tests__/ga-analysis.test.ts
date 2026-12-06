import { describe, expect, it } from 'vitest'
import {
  buildGaSection,
  compareByDimension,
  formatDuration,
  gaUnavailableLine,
  normalizePath,
  parseRunReport,
  reportPeriods,
  safeErrorMessage,
  landingPagesFromRows,
  countriesFromRows,
  totalsFromRows,
  uiContentCandidates,
  type GaLandingPage,
  type GaReportData,
  type RunReportResponse,
} from '../../../scripts/gsc/ga-analysis.ts'
import type { GscRow } from '../../../scripts/gsc/analysis.ts'

const SITE = 'https://plotrai.in'

function gsc(path: string, impressions: number, clicks: number, position = 8): GscRow {
  return { query: `q ${path}`, page: `${SITE}${path}`, impressions, clicks, ctr: clicks / impressions, position }
}

describe('reportPeriods', () => {
  it('ends the current period lagDays ago and puts the previous period right before it', () => {
    const p = reportPeriods(new Date('2026-12-06T10:00:00Z'), 3, 28)
    expect(p.current).toEqual({ start: '2026-11-06', end: '2026-12-03' })
    expect(p.previous).toEqual({ start: '2026-10-09', end: '2026-11-05' })
  })

  it('crosses month and year boundaries', () => {
    const p = reportPeriods(new Date('2027-01-02T00:00:00Z'), 0, 7)
    expect(p.current).toEqual({ start: '2026-12-27', end: '2027-01-02' })
    expect(p.previous).toEqual({ start: '2026-12-20', end: '2026-12-26' })
  })
})

describe('parseRunReport', () => {
  const response: RunReportResponse = {
    dimensionHeaders: [{ name: 'sessionDefaultChannelGroup' }],
    metricHeaders: [{ name: 'sessions' }, { name: 'engagementRate' }],
    rows: [
      { dimensionValues: [{ value: 'Organic Search' }], metricValues: [{ value: '120' }, { value: '0.55' }] },
      { dimensionValues: [{ value: 'Direct' }], metricValues: [{ value: '40' }, { value: 'not-a-number' }] },
    ],
  }

  it('maps header names to dimension strings and numeric metrics', () => {
    const rows = parseRunReport(response)
    expect(rows[0]).toEqual({
      dimensions: { sessionDefaultChannelGroup: 'Organic Search' },
      metrics: { sessions: 120, engagementRate: 0.55 },
    })
    expect(rows[1].metrics.engagementRate).toBe(0)
  })

  it('returns no rows when GA sends none', () => {
    expect(parseRunReport({})).toEqual([])
  })

  it('reads landing pages with average engagement time per session', () => {
    const pages = landingPagesFromRows(
      parseRunReport({
        dimensionHeaders: [{ name: 'landingPage' }],
        metricHeaders: [{ name: 'sessions' }, { name: 'engagementRate' }, { name: 'userEngagementDuration' }],
        rows: [
          { dimensionValues: [{ value: '/stamp-duty/punjab' }], metricValues: [{ value: '60' }, { value: '0.2' }, { value: '360' }] },
          { dimensionValues: [{ value: '(not set)' }], metricValues: [{ value: '9' }, { value: '0' }, { value: '0' }] },
        ],
      }),
    )
    expect(pages).toEqual([{ path: '/stamp-duty/punjab', sessions: 60, engagementRate: 0.2, avgEngagementSeconds: 6 }])
  })

  it('reads countries, top N', () => {
    const rows = parseRunReport({
      dimensionHeaders: [{ name: 'country' }],
      metricHeaders: [{ name: 'sessions' }],
      rows: [
        { dimensionValues: [{ value: 'India' }], metricValues: [{ value: '180' }] },
        { dimensionValues: [{ value: 'United States' }], metricValues: [{ value: '12' }] },
      ],
    })
    expect(countriesFromRows(rows, 1)).toEqual([{ country: 'India', sessions: 180 }])
  })
})

describe('totals and comparisons', () => {
  it('reads totals and derives the engagement rate from sessions', () => {
    const totals = totalsFromRows(
      parseRunReport({
        metricHeaders: [
          { name: 'activeUsers' },
          { name: 'newUsers' },
          { name: 'sessions' },
          { name: 'engagedSessions' },
        ],
        rows: [{ metricValues: [{ value: '90' }, { value: '70' }, { value: '200' }, { value: '110' }] }],
      }),
    )
    expect(totals).toEqual({ activeUsers: 90, newUsers: 70, sessions: 200, engagedSessions: 110, engagementRate: 0.55 })
  })

  it('returns zero totals for an empty range', () => {
    expect(totalsFromRows([]).engagementRate).toBe(0)
  })

  it('compares a dimension across periods, top N by current sessions, keeping items only seen before', () => {
    const channel = (name: string, sessions: number) => ({
      dimensionValues: [{ value: name }],
      metricValues: [{ value: String(sessions) }],
    })
    const headers = { dimensionHeaders: [{ name: 'sessionDefaultChannelGroup' }], metricHeaders: [{ name: 'sessions' }] }
    const current = parseRunReport({ ...headers, rows: [channel('Organic Search', 100), channel('Direct', 30)] })
    const previous = parseRunReport({ ...headers, rows: [channel('Organic Search', 60), channel('Referral', 5)] })
    const result = compareByDimension(current, previous, 'sessionDefaultChannelGroup', 'sessions', 10)
    expect(result).toEqual([
      { key: 'Organic Search', current: 100, previous: 60, delta: 40 },
      { key: 'Direct', current: 30, previous: 0, delta: 30 },
      { key: 'Referral', current: 0, previous: 5, delta: -5 },
    ])
    expect(compareByDimension(current, previous, 'sessionDefaultChannelGroup', 'sessions', 1)).toHaveLength(1)
  })
})

describe('normalizePath', () => {
  it('turns GSC URLs and GA landing pages into the same key', () => {
    expect(normalizePath('https://plotrai.in/stamp-duty/punjab/')).toBe('/stamp-duty/punjab')
    expect(normalizePath('https://www.plotrai.in/stamp-duty/punjab?x=1')).toBe('/stamp-duty/punjab')
    expect(normalizePath('/stamp-duty/punjab?utm_source=x')).toBe('/stamp-duty/punjab')
    expect(normalizePath('https://plotrai.in/')).toBe('/')
    expect(normalizePath('')).toBe('/')
  })
})

describe('uiContentCandidates', () => {
  const landing: GaLandingPage[] = [
    { path: '/stamp-duty/punjab', sessions: 60, engagementRate: 0.2, avgEngagementSeconds: 6 },
    { path: '/construction-cost-calculator', sessions: 300, engagementRate: 0.7, avgEngagementSeconds: 95 },
    { path: '/plot-converter/', sessions: 20, engagementRate: 0.35, avgEngagementSeconds: 40 },
    { path: '/tiny', sessions: 2, engagementRate: 0, avgEngagementSeconds: 0 },
  ]
  const gscRows: GscRow[] = [
    gsc('/stamp-duty/punjab', 7000, 65),
    gsc('/construction-cost-calculator', 2000, 300, 2),
    gsc('/plot-converter', 900, 18),
    gsc('/ghost-page', 1500, 40),
    gsc('/tiny', 800, 2),
    gsc('/rare', 20, 0),
  ]

  it('flags high-impression pages with weak engagement, worst first, with a reason', () => {
    const result = uiContentCandidates(gscRows, landing)
    expect(result.map((c) => c.path)).toEqual(['/stamp-duty/punjab', '/ghost-page', '/plot-converter'])
    expect(result[0].reason).toMatch(/engagement rate 20\.0%/)
    expect(result[0].reason).toMatch(/6s/)
    expect(result[1].reason).toMatch(/no GA landing sessions/)
    expect(result[2].impressions).toBe(900)
  })

  it('leaves out well-engaged pages, low-impression pages and pages with too few sessions to judge', () => {
    const paths = uiContentCandidates(gscRows, landing).map((c) => c.path)
    expect(paths).not.toContain('/construction-cost-calculator')
    expect(paths).not.toContain('/rare')
    expect(paths).not.toContain('/tiny')
  })

  it('aggregates GSC rows for the same path across hosts and queries', () => {
    const result = uiContentCandidates(
      [gsc('/stamp-duty/punjab', 60, 1), { ...gsc('/stamp-duty/punjab', 60, 1), page: 'https://www.plotrai.in/stamp-duty/punjab/' }],
      landing,
    )
    expect(result).toHaveLength(1)
    expect(result[0].impressions).toBe(120)
  })

  it('respects the limit', () => {
    expect(uiContentCandidates(gscRows, landing, { limit: 1 })).toHaveLength(1)
  })
})

describe('formatting', () => {
  it('formats durations', () => {
    expect(formatDuration(0)).toBe('0s')
    expect(formatDuration(42.4)).toBe('42s')
    expect(formatDuration(65)).toBe('1m 05s')
  })

  it('builds the unavailable line', () => {
    expect(gaUnavailableLine('403 PERMISSION_DENIED')).toBe('Google Analytics: unavailable (403 PERMISSION_DENIED)')
  })

  it('keeps only a short, token-free error message', () => {
    const body = JSON.stringify({
      error: { code: 403, status: 'PERMISSION_DENIED', message: 'User does not have sufficient permissions for this property.' },
    })
    expect(safeErrorMessage(403, body)).toBe('403 PERMISSION_DENIED: User does not have sufficient permissions for this property.')
    const leaky = safeErrorMessage(500, 'bad Bearer ya29.a0AfH6SMsecret token eyJhbGciOiJSUzI1NiJ9.eyJpc3MiOiJ4In0.sig')
    expect(leaky).not.toContain('ya29.a0AfH6SMsecret')
    expect(leaky).not.toContain('eyJhbGciOiJSUzI1NiJ9')
    expect(safeErrorMessage(500, 'x'.repeat(1000)).length).toBeLessThanOrEqual(220)
  })
})

describe('buildGaSection', () => {
  const data: GaReportData = {
    propertyId: '542450117',
    current: { start: '2026-11-06', end: '2026-12-03' },
    previous: { start: '2026-10-09', end: '2026-11-05' },
    totals: {
      current: { activeUsers: 90, newUsers: 70, sessions: 200, engagedSessions: 110, engagementRate: 0.55 },
      previous: { activeUsers: 80, newUsers: 75, sessions: 150, engagedSessions: 90, engagementRate: 0.6 },
    },
    channels: [{ key: 'Organic Search', current: 100, previous: 60, delta: 40 }],
    landingPages: [{ path: '/stamp-duty/punjab', sessions: 60, engagementRate: 0.2, avgEngagementSeconds: 6 }],
    candidates: [
      { path: '/stamp-duty/punjab', impressions: 7000, clicks: 65, sessions: 60, engagementRate: 0.2, avgEngagementSeconds: 6, reason: 'engagement rate 20.0%' },
    ],
    countries: [{ country: 'India', sessions: 180 }],
  }

  it('renders every subsection with changes', () => {
    const md = buildGaSection(data)
    for (const heading of [
      '## Google Analytics',
      '### Totals',
      '### Sessions by channel',
      '### Top landing pages',
      '### UI/content candidates',
      '### Top countries',
    ]) {
      expect(md).toContain(heading)
    }
    expect(md).toContain('| Active users | 90 | 80 | +10 |')
    expect(md).toContain('| Engagement rate | 55.0% | 60.0% | -5.0 pts |')
    expect(md).toContain('| Organic Search | 100 | 60 | +40 |')
    expect(md).toContain('`/stamp-duty/punjab`')
    expect(md).toContain('| India | 180 |')
  })

  it('says so when a table is empty', () => {
    const md = buildGaSection({ ...data, candidates: [], countries: [] })
    expect(md).toContain('_None this period._')
  })
})
