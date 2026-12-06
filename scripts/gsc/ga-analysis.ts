/**
 * Pure Google Analytics 4 helpers for the weekly report: period maths, runReport parsing, the
 * Search Console ↔ GA landing page join and the Markdown section. No network or file access here,
 * so it can be unit-tested with fixture data (src/lib/__tests__/ga-analysis.test.ts).
 *
 * Node runs this file directly (type stripping), so keep to erasable TypeScript: no enums,
 * namespaces or parameter properties.
 */
import type { GscRow } from './analysis.ts'

export interface Period {
  /** Inclusive ISO dates */
  start: string
  end: string
}

function isoDaysBefore(today: Date, days: number) {
  const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate()))
  d.setUTCDate(d.getUTCDate() - days)
  return d.toISOString().slice(0, 10)
}

/**
 * The current period ends `lagDays` before `today` and lasts `periodDays`; the previous period is
 * the same length, immediately before it. Used for both Search Console and GA.
 */
export function reportPeriods(today: Date, lagDays: number, periodDays: number): { current: Period; previous: Period } {
  return {
    current: { start: isoDaysBefore(today, lagDays + periodDays - 1), end: isoDaysBefore(today, lagDays) },
    previous: {
      start: isoDaysBefore(today, lagDays + 2 * periodDays - 1),
      end: isoDaysBefore(today, lagDays + periodDays),
    },
  }
}

export interface RunReportQuery {
  dimensions?: string[]
  metrics: string[]
  /** When set, rows are ordered by sessions (descending) and paged with limit/offset */
  limit?: number
  offset?: number
}

/** The JSON body for POST properties/{id}:runReport, one date range. */
export function runReportBody(period: Period, query: RunReportQuery) {
  return {
    dateRanges: [{ startDate: period.start, endDate: period.end }],
    dimensions: (query.dimensions ?? []).map((name) => ({ name })),
    metrics: query.metrics.map((name) => ({ name })),
    ...(query.limit
      ? {
          limit: query.limit,
          ...(query.offset ? { offset: query.offset } : {}),
          orderBys: [{ metric: { metricName: 'sessions' }, desc: true }],
        }
      : {}),
  }
}

/** The subset of the GA Data API v1beta runReport response we read. */
export interface RunReportResponse {
  /** Total rows matching the query, across all pages */
  rowCount?: number
  dimensionHeaders?: Array<{ name: string }>
  metricHeaders?: Array<{ name: string }>
  rows?: Array<{
    dimensionValues?: Array<{ value?: string }>
    metricValues?: Array<{ value?: string }>
  }>
}

export interface GaRow {
  dimensions: Record<string, string>
  metrics: Record<string, number>
}

export function parseRunReport(response: RunReportResponse): GaRow[] {
  const dims = (response.dimensionHeaders ?? []).map((h) => h.name)
  const mets = (response.metricHeaders ?? []).map((h) => h.name)
  return (response.rows ?? []).map((row) => {
    const dimensions: Record<string, string> = {}
    dims.forEach((name, i) => {
      dimensions[name] = row.dimensionValues?.[i]?.value ?? ''
    })
    const metrics: Record<string, number> = {}
    mets.forEach((name, i) => {
      const n = Number(row.metricValues?.[i]?.value)
      metrics[name] = Number.isFinite(n) ? n : 0
    })
    return { dimensions, metrics }
  })
}

export interface GaTotals {
  activeUsers: number
  newUsers: number
  sessions: number
  engagedSessions: number
  /** 0–1, engaged sessions / sessions */
  engagementRate: number
}

export function totalsFromRows(rows: ReadonlyArray<GaRow>): GaTotals {
  const total = (name: string) => rows.reduce((t, r) => t + (r.metrics[name] ?? 0), 0)
  const sessions = total('sessions')
  const engagedSessions = total('engagedSessions')
  return {
    activeUsers: total('activeUsers'),
    newUsers: total('newUsers'),
    sessions,
    engagedSessions,
    engagementRate: sessions ? engagedSessions / sessions : 0,
  }
}

export interface DimensionChange {
  key: string
  current: number
  previous: number
  delta: number
}

/** One metric by one dimension in both periods, top `limit` by the current value. */
export function compareByDimension(
  current: ReadonlyArray<GaRow>,
  previous: ReadonlyArray<GaRow>,
  dimension: string,
  metric: string,
  limit: number,
): DimensionChange[] {
  const sumBy = (rows: ReadonlyArray<GaRow>) => {
    const m = new Map<string, number>()
    for (const r of rows) {
      const key = r.dimensions[dimension] ?? ''
      m.set(key, (m.get(key) ?? 0) + (r.metrics[metric] ?? 0))
    }
    return m
  }
  const now = sumBy(current)
  const before = sumBy(previous)
  return [...new Set([...now.keys(), ...before.keys()])]
    .map((key) => {
      const c = now.get(key) ?? 0
      const p = before.get(key) ?? 0
      return { key, current: c, previous: p, delta: c - p }
    })
    .sort((a, b) => b.current - a.current || b.previous - a.previous)
    .slice(0, limit)
}

const UNRESERVED = /^[A-Za-z0-9\-._~]$/

/**
 * Full URL, path or path + query string → a comparable path: no query, fragment or trailing
 * slash, a leading "//" collapsed (so it is never read as a host), and percent-encoding
 * normalised per RFC 3986 (upper-case hex, unreserved characters decoded). GA placeholders such
 * as "(not set)" are returned unchanged so they never match a real path.
 */
export function normalizePath(input: string): string {
  if (input.startsWith('(')) return input
  const raw = input.replace(/^\/{2,}/, '/')
  let path: string
  try {
    path = new URL(raw, 'https://placeholder.invalid').pathname
  } catch {
    path = raw.split(/[?#]/)[0]
  }
  path = path.replace(/%([0-9a-fA-F]{2})/g, (_match, hex: string) => {
    const char = String.fromCharCode(parseInt(hex, 16))
    return UNRESERVED.test(char) ? char : `%${hex.toUpperCase()}`
  })
  if (path.length > 1) path = path.replace(/\/+$/, '')
  return path || '/'
}

export interface GaLandingPage {
  path: string
  sessions: number
  /** 0–1 */
  engagementRate: number
  /** userEngagementDuration / sessions */
  avgEngagementSeconds: number
}

/** Rows with landingPage + sessions, engagementRate, userEngagementDuration. Drops "(not set)". */
export function landingPagesFromRows(rows: ReadonlyArray<GaRow>): GaLandingPage[] {
  return rows
    .filter((r) => {
      const page = r.dimensions.landingPage ?? ''
      return page !== '' && page !== '(not set)'
    })
    .map((r) => {
      const sessions = r.metrics.sessions ?? 0
      return {
        path: r.dimensions.landingPage,
        sessions,
        engagementRate: r.metrics.engagementRate ?? 0,
        avgEngagementSeconds: sessions ? (r.metrics.userEngagementDuration ?? 0) / sessions : 0,
      }
    })
    .sort((a, b) => b.sessions - a.sessions)
}

/**
 * GA landing page paths are visitor-controlled (anyone can request any URL), and an autonomous
 * agent reads this report. Only paths Search Console also knows are shown by name; the rest are
 * summed into one "other" row.
 */
export function splitTrustedLandingPages(
  landingPages: ReadonlyArray<GaLandingPage>,
  gscRows: ReadonlyArray<GscRow>,
): { trusted: GaLandingPage[]; other: { pages: number; sessions: number } } {
  const known = new Set(gscRows.map((r) => normalizePath(r.page)))
  const trusted: GaLandingPage[] = []
  const other = { pages: 0, sessions: 0 }
  for (const page of landingPages) {
    if (known.has(normalizePath(page.path))) {
      trusted.push(page)
    } else {
      other.pages += 1
      other.sessions += page.sessions
    }
  }
  return { trusted, other }
}

export interface GaCountry {
  country: string
  sessions: number
}

export function countriesFromRows(rows: ReadonlyArray<GaRow>, limit = 5): GaCountry[] {
  return rows
    .map((r) => ({ country: r.dimensions.country ?? '', sessions: r.metrics.sessions ?? 0 }))
    .filter((c) => c.country !== '')
    .sort((a, b) => b.sessions - a.sessions)
    .slice(0, limit)
}

export interface UiContentCandidate {
  path: string
  impressions: number
  clicks: number
  /** GA landing sessions; 0 when GA has no row for the path */
  sessions: number
  engagementRate: number
  avgEngagementSeconds: number
  reason: string
}

export interface CandidateOptions {
  /** Search Console impressions needed before a page is worth looking at */
  minImpressions?: number
  /** GA sessions needed before engagement numbers mean anything */
  minSessions?: number
  /** Search clicks that should have produced GA sessions */
  minClicksForMissing?: number
  /** Below this ratio of GA landing sessions to search clicks, tagging is suspect */
  minSessionsPerClick?: number
  /** Below this engagement rate (0–1) a page is flagged */
  maxEngagementRate?: number
  /** Below this average engagement time per session a page is flagged */
  minEngagementSeconds?: number
  limit?: number
}

function pct(n: number) {
  return `${(n * 100).toFixed(1)}%`
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds)
  if (s < 60) return `${s}s`
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, '0')}s`
}

/**
 * Pages Search Console shows a lot (high impressions) whose GA landing sessions engage poorly, or
 * which get search clicks but no GA sessions at all. Scored by impressions × (1 − engagement rate),
 * so big, badly engaging pages come first.
 */
export function uiContentCandidates(
  gscRows: ReadonlyArray<GscRow>,
  landingPages: ReadonlyArray<GaLandingPage>,
  options: CandidateOptions = {},
): UiContentCandidate[] {
  const {
    minImpressions = 100,
    minSessions = 5,
    minClicksForMissing = 5,
    minSessionsPerClick = 0.3,
    maxEngagementRate = 0.45,
    minEngagementSeconds = 15,
    limit = 10,
  } = options

  const search = new Map<string, { impressions: number; clicks: number }>()
  for (const r of gscRows) {
    const key = normalizePath(r.page)
    const t = search.get(key) ?? { impressions: 0, clicks: 0 }
    t.impressions += r.impressions
    t.clicks += r.clicks
    search.set(key, t)
  }

  const ga = new Map<string, { sessions: number; engaged: number; seconds: number }>()
  for (const p of landingPages) {
    const key = normalizePath(p.path)
    const t = ga.get(key) ?? { sessions: 0, engaged: 0, seconds: 0 }
    t.sessions += p.sessions
    t.engaged += p.engagementRate * p.sessions
    t.seconds += p.avgEngagementSeconds * p.sessions
    ga.set(key, t)
  }

  const candidates: Array<UiContentCandidate & { score: number }> = []
  for (const [path, s] of search) {
    if (s.impressions < minImpressions) continue
    const g = ga.get(path) ?? { sessions: 0, engaged: 0, seconds: 0 }
    const engagementRate = g.sessions ? g.engaged / g.sessions : 0
    const avgEngagementSeconds = g.sessions ? g.seconds / g.sessions : 0
    // Tagging check first, so pages with a handful of sessions are not dropped by minSessions
    if (s.clicks >= minClicksForMissing && g.sessions / s.clicks < minSessionsPerClick) {
      candidates.push({
        path,
        impressions: s.impressions,
        clicks: s.clicks,
        sessions: g.sessions,
        engagementRate,
        avgEngagementSeconds,
        reason: g.sessions
          ? `${s.clicks} search clicks but only ${g.sessions} GA landing sessions (partial tracking? check tagging, redirects or consent)`
          : `${s.clicks} search clicks but no GA landing sessions (check tagging, redirects or consent)`,
        score: s.impressions,
      })
      continue
    }
    if (g.sessions < minSessions) continue
    const problems: string[] = []
    if (engagementRate < maxEngagementRate) problems.push(`engagement rate ${pct(engagementRate)}`)
    if (avgEngagementSeconds < minEngagementSeconds) {
      problems.push(`avg engagement ${formatDuration(avgEngagementSeconds)} per session`)
    }
    if (!problems.length) continue
    candidates.push({
      path,
      impressions: s.impressions,
      clicks: s.clicks,
      sessions: g.sessions,
      engagementRate,
      avgEngagementSeconds,
      reason: `${problems.join(', ')} on ${g.sessions} sessions, ${s.impressions} impressions`,
      score: s.impressions * (1 - engagementRate),
    })
  }

  return candidates
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ score: _score, ...c }) => c)
}

export function gaUnavailableLine(reason: string): string {
  return `Google Analytics: unavailable (${reason})`
}

const MAX_ERROR_LENGTH = 200

/**
 * A short, log-safe error description: Google's error status + message when the body is JSON,
 * otherwise the body itself, with anything that looks like a token or JWT redacted and the
 * result truncated.
 */
export function safeErrorMessage(status: number | string, body: string): string {
  let text = body
  try {
    const parsed = JSON.parse(body) as { error?: { status?: string; message?: string } | string }
    if (parsed && typeof parsed.error === 'object') {
      text = [parsed.error.status, parsed.error.message].filter(Boolean).join(': ')
    } else if (parsed && typeof parsed.error === 'string') {
      text = parsed.error
    }
  } catch {
    // not JSON: use the raw body, redacted below
  }
  text = text
    .replace(/Bearer\s+\S+/gi, 'Bearer [redacted]')
    .replace(/ya29\.[\w.-]+/g, '[redacted]')
    .replace(/eyJ[\w-]+\.[\w-]+(\.[\w-]+)?/g, '[redacted]')
    .replace(/-----BEGIN [^-]+-----[\s\S]*?(-----END [^-]+-----|$)/g, '[redacted]')
    .replace(/\s+/g, ' ')
    .trim()
  if (text.length > MAX_ERROR_LENGTH) text = `${text.slice(0, MAX_ERROR_LENGTH)}…`
  return text ? `${status} ${text}` : String(status)
}

export interface GaReportData {
  propertyId: string
  current: Period
  previous: Period
  totals: { current: GaTotals; previous: GaTotals }
  channels: DimensionChange[]
  /** Trusted (Search Console-known) landing pages sorted by sessions; the section shows 15 */
  landingPages: GaLandingPage[]
  /** Landing pages left out because Search Console doesn't know their path */
  otherLandingPages: { pages: number; sessions: number }
  candidates: UiContentCandidate[]
  countries: GaCountry[]
}

function signed(n: number) {
  return n > 0 ? `+${n}` : String(n)
}

/**
 * GA dimension values are untrusted text that ends up in Markdown an agent reads: no pipes (they
 * break the table), no backticks (they break code spans), no control or bidi-override characters
 * (they can hide or reorder text, or start a new line).
 */
function cell(text: string) {
  return text
    .replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069\ufeff]/g, '')
    .replace(/\|/g, '/')
    .replace(/`/g, "'")
    .slice(0, 200)
}

function table(header: string, rows: string[]) {
  if (!rows.length) return '_None this period._\n'
  return `${header}\n${rows.join('\n')}\n`
}

/** The "Google Analytics" section appended to the weekly Markdown report. */
export function buildGaSection(data: GaReportData): string {
  const { current: c, previous: p } = data.totals
  const range = (period: Period) => `${period.start} to ${period.end}`
  if (c.sessions === 0) {
    const line =
      p.sessions > 0
        ? `Google Analytics: property ${data.propertyId} returned no data for ${range(data.current)}, after ${p.sessions} sessions in ${range(data.previous)}. Tracking broke; fix tagging before acting on GA metrics.`
        : `Google Analytics: property ${data.propertyId} returned no data for ${range(data.current)}. The GA tag is probably not firing site-wide; fix tagging before acting on GA metrics.`
    return `\n## Google Analytics\n\n${line}\n`
  }
  const countRow = (label: string, key: keyof GaTotals) =>
    `| ${label} | ${c[key]} | ${p[key]} | ${signed(c[key] - p[key])} |`
  // Round first (to 0.1 pt) and turn -0 into 0, so it never prints "-0.0 pts"
  const rateDelta = Math.round((c.engagementRate - p.engagementRate) * 1000) / 10 || 0
  const rateChange = `${rateDelta > 0 ? '+' : ''}${rateDelta.toFixed(1)} pts`

  return `
## Google Analytics

Property: \`${data.propertyId}\`. Period: ${data.current.start} to ${data.current.end}, compared with ${data.previous.start} to ${data.previous.end}.

### Totals

| | This period | Previous | Change |
|---|---:|---:|---:|
${countRow('Active users', 'activeUsers')}
${countRow('New users', 'newUsers')}
${countRow('Sessions', 'sessions')}
${countRow('Engaged sessions', 'engagedSessions')}
| Engagement rate | ${pct(c.engagementRate)} | ${pct(p.engagementRate)} | ${rateChange} |

### Sessions by channel

${table(
  '| Channel | Sessions | Before | Change |\n|---|---:|---:|---:|',
  data.channels.map((ch) => `| ${cell(ch.key)} | ${ch.current} | ${ch.previous} | ${signed(ch.delta)} |`),
)}
### Top landing pages

${table(
  '| Landing page | Sessions | Engagement rate | Avg engagement / session |\n|---|---:|---:|---:|',
  [
    ...data.landingPages
      .slice(0, 15)
      .map((lp) => `| \`${cell(lp.path)}\` | ${lp.sessions} | ${pct(lp.engagementRate)} | ${formatDuration(lp.avgEngagementSeconds)} |`),
    ...(data.otherLandingPages.pages
      ? [`| other (${data.otherLandingPages.sessions} sessions) | ${data.otherLandingPages.sessions} | | |`]
      : []),
  ],
)}
Only paths Search Console also reports are listed by name.

### UI/content candidates

High Search Console impressions, weak GA engagement. Look at these pages for UI or content fixes.

${table(
  '| Page | Impr. | Clicks | Sessions | Reason |\n|---|---:|---:|---:|---|',
  data.candidates.map((cd) => `| \`${cell(cd.path)}\` | ${cd.impressions} | ${cd.clicks} | ${cd.sessions} | ${cell(cd.reason)} |`),
)}
### Top countries

${table(
  '| Country | Sessions |\n|---|---:|',
  data.countries.map((co) => `| ${cell(co.country)} | ${co.sessions} |`),
)}`
}
