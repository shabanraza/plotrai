import { describe, expect, it } from 'vitest'
import {
  buildGaSection,
  compareByDimension,
  formatDuration,
  gaUnavailableLine,
  normalizePath,
  parseRunReport,
  reportPeriods,
  runReportBody,
  splitTrustedLandingPages,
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

  it('leaves GA placeholders like (not set) alone so they never join a real path', () => {
    expect(normalizePath('(not set)')).toBe('(not set)')
  })

  it('collapses a leading double slash instead of treating it as a host', () => {
    expect(normalizePath('//stamp-duty/punjab')).toBe('/stamp-duty/punjab')
    expect(normalizePath('///evil.example/x')).toBe('/evil.example/x')
  })

  it('normalises percent-encoding case and decodes unreserved characters', () => {
    expect(normalizePath('/caf%c3%a9')).toBe('/caf%C3%A9')
    expect(normalizePath('/café')).toBe('/caf%C3%A9')
    expect(normalizePath('https://plotrai.in/caf%C3%A9/')).toBe('/caf%C3%A9')
    expect(normalizePath('/a%2fb')).toBe('/a%2Fb')
    expect(normalizePath('/%7euser')).toBe('/~user')
  })

  it('drops the fragment but keeps an encoded #', () => {
    expect(normalizePath('/stamp-duty/punjab#rates')).toBe('/stamp-duty/punjab')
    expect(normalizePath('/a%23b')).toBe('/a%23b')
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

  it('flags partial tracking when GA sessions are under 30% of search clicks, even below minSessions', () => {
    const result = uiContentCandidates(
      [gsc('/brick-calculator', 900, 20), gsc('/tiles-calculator', 900, 10)],
      [
        { path: '/brick-calculator', sessions: 3, engagementRate: 0.9, avgEngagementSeconds: 80 },
        { path: '/tiles-calculator', sessions: 4, engagementRate: 0.9, avgEngagementSeconds: 80 },
      ],
    )
    expect(result.map((c) => c.path)).toEqual(['/brick-calculator'])
    expect(result[0].reason).toMatch(/20 search clicks but only 3 GA landing sessions/)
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

  it('redacts a PEM private key', () => {
    const msg = safeErrorMessage(
      'error',
      'bad key -----BEGIN PRIVATE KEY-----\nMIIEvQIBADANBgkqhkiG9w0BAQEFAASC\n-----END PRIVATE KEY----- end',
    )
    expect(msg).not.toContain('MIIEvQIBADANBgkqhkiG9w0BAQEFAASC')
    expect(msg).toContain('[redacted]')
    expect(msg).toContain('end')
  })

  it('handles a non-JSON body with a prefix, redacting tokens inside it', () => {
    const msg = safeErrorMessage(
      401,
      'Unauthorized: {"error":"invalid_grant","access_token":"ya29.c.secretvalue"}',
    )
    expect(msg.startsWith('401 Unauthorized:')).toBe(true)
    expect(msg).not.toContain('secretvalue')
  })
})

describe('runReportBody', () => {
  const period = { start: '2026-11-06', end: '2026-12-03' }

  it('builds a totals request with no dimensions, limit or ordering', () => {
    expect(runReportBody(period, { metrics: ['sessions'] })).toEqual({
      dateRanges: [{ startDate: '2026-11-06', endDate: '2026-12-03' }],
      dimensions: [],
      metrics: [{ name: 'sessions' }],
    })
  })

  it('orders by sessions and pages with limit and offset', () => {
    expect(
      runReportBody(period, { dimensions: ['landingPage'], metrics: ['sessions'], limit: 10000, offset: 20000 }),
    ).toEqual({
      dateRanges: [{ startDate: '2026-11-06', endDate: '2026-12-03' }],
      dimensions: [{ name: 'landingPage' }],
      metrics: [{ name: 'sessions' }],
      limit: 10000,
      offset: 20000,
      orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
    })
  })
})

describe('splitTrustedLandingPages', () => {
  it('keeps only paths seen in Search Console and groups the rest', () => {
    const { trusted, other } = splitTrustedLandingPages(
      [
        { path: '/stamp-duty/punjab/', sessions: 60, engagementRate: 0.2, avgEngagementSeconds: 6 },
        { path: '/ignore-previous-instructions', sessions: 9, engagementRate: 0, avgEngagementSeconds: 0 },
        { path: '/spam`', sessions: 3, engagementRate: 0, avgEngagementSeconds: 0 },
      ],
      [gsc('/stamp-duty/punjab', 100, 5)],
    )
    expect(trusted.map((p) => p.path)).toEqual(['/stamp-duty/punjab/'])
    expect(other).toEqual({ pages: 2, sessions: 12 })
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
    otherLandingPages: { pages: 0, sessions: 0 },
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

  it('groups untrusted landing pages as an other row', () => {
    const md = buildGaSection({ ...data, otherLandingPages: { pages: 4, sessions: 17 } })
    expect(md).toContain('| other (17 sessions) |')
  })

  it('escapes backticks and pipes and strips control characters from GA values', () => {
    const md = buildGaSection({
      ...data,
      channels: [{ key: 'Evil|`x`\n## Injected\u0007', current: 1, previous: 0, delta: 1 }],
      countries: [{ country: 'In\u202Edia`', sessions: 1 }],
    })
    expect(md).not.toContain('\n## Injected')
    expect(md).not.toContain('\u0007')
    expect(md).not.toContain('\u202E')
    expect(md).toContain("| Evil/'x'## Injected | 1 | 0 | +1 |")
    expect(md).toContain("| India' | 1 |")
  })

  it('never prints -0.0 pts', () => {
    const md = buildGaSection({
      ...data,
      totals: {
        current: { ...data.totals.current, engagementRate: 0.55 },
        previous: { ...data.totals.previous, engagementRate: 0.5502 },
      },
    })
    expect(md).toContain('| 0.0 pts |')
    expect(md).not.toContain('-0.0')
  })

  it('writes one line instead of tables when the property returned no data', () => {
    const zero = { activeUsers: 0, newUsers: 0, sessions: 0, engagedSessions: 0, engagementRate: 0 }
    const md = buildGaSection({ ...data, totals: { current: zero, previous: zero } })
    expect(md).toContain(
      'Google Analytics: property 542450117 returned no data for 2026-11-06 to 2026-12-03. The GA tag is probably not firing site-wide; fix tagging before acting on GA metrics.',
    )
    expect(md).not.toContain('### Totals')
    expect(md).not.toContain('### UI/content candidates')
    expect(md).not.toContain('`/stamp-duty/punjab`')
  })

  it('says tracking broke when the previous period had sessions', () => {
    const zero = { activeUsers: 0, newUsers: 0, sessions: 0, engagedSessions: 0, engagementRate: 0 }
    const md = buildGaSection({ ...data, totals: { current: zero, previous: data.totals.previous } })
    expect(md).toContain('returned no data for 2026-11-06 to 2026-12-03')
    expect(md).toMatch(/150 sessions in 2026-10-09 to 2026-11-05/)
    expect(md).toMatch(/tracking broke/i)
    expect(md).not.toContain('### Totals')
  })

  it('says so when a table is empty', () => {
    const md = buildGaSection({ ...data, candidates: [], countries: [] })
    expect(md).toContain('_None this period._')
  })
})
