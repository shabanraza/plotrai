#!/usr/bin/env node
/// <reference types="node" />
/**
 * Weekly Search Console + Google Analytics 4 report.
 *
 * Pulls the last 28 days of query + page data (and the 28 days before, for comparison) with the
 * Search Console API, and writes reports/gsc/<end-date>.md: totals, top pages, biggest movers,
 * striking-distance queries, low-CTR snippets and new page candidates.
 *
 * It then adds a "Google Analytics" section for the same two periods from the GA4 Data API:
 * totals, sessions by channel, top landing pages, top countries, and "UI/content candidates"
 * (pages with high Search Console impressions but weak GA engagement or suspect tagging). Landing
 * pages are listed by name only when Search Console also reports the path (GA paths are
 * visitor-controlled); the rest are grouped as "other". If the property returns no sessions for
 * the period, the section is a single "fix tagging first" line. If the GA call fails
 * (no access, API disabled, …) the report still gets written with a
 * "Google Analytics: unavailable (…)" line and the script exits 0. Search Console failures
 * stay fatal.
 *
 * Credentials (never commit or print the key):
 *   GSC_SERVICE_ACCOUNT_JSON  the service-account key JSON itself (cloud routine secret), or
 *   GSC_KEY_FILE              a path to the key file (local runs)
 *   GSC_SITE_URL              optional; e.g. "sc-domain:plotrai.in". Defaults to whichever
 *                             plotrai.in property the service account can see.
 *   GA_PROPERTY_ID            optional; the GA4 property ID. Defaults to 542450117 (plotrai,
 *                             measurement ID G-QMLY268P0K).
 *
 * The service account's client_email must be added as a user on the Search Console property,
 * and the Search Console API enabled in its Google Cloud project. For the GA section, the same
 * client_email needs Viewer access on the GA4 property, and the Google Analytics Data API must
 * be enabled in the same Cloud project. Both use the same key.
 *
 * Run: node scripts/gsc-weekly-report.ts [--out reports/gsc] [--stdout]
 */
import { createSign } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { buildReport, type GscRow } from './gsc/analysis.ts'
import {
  buildGaSection,
  compareByDimension,
  countriesFromRows,
  gaUnavailableLine,
  landingPagesFromRows,
  parseRunReport,
  reportPeriods,
  runReportBody,
  safeErrorMessage,
  splitTrustedLandingPages,
  totalsFromRows,
  uiContentCandidates,
  type GaRow,
  type Period,
  type RunReportQuery,
  type RunReportResponse,
} from './gsc/ga-analysis.ts'

const GSC_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly'
const GA_SCOPE = 'https://www.googleapis.com/auth/analytics.readonly'
const GA_API = 'https://analyticsdata.googleapis.com/v1beta'
const DEFAULT_GA_PROPERTY_ID = '542450117'
/** Rows per runReport page for landing pages (the GSC join needs them all; the report shows 15). */
const GA_PAGE_SIZE = 10000
/** Safety cap on landing-page pagination */
const GA_MAX_PAGES = 10
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const API = 'https://www.googleapis.com/webmasters/v3'
/** Search Console data lags ~2–3 days; end the window where it is complete. */
const DATA_LAG_DAYS = 3
const PERIOD_DAYS = 28
const ROW_LIMIT = 25000

interface ServiceAccount {
  client_email: string
  private_key: string
}

async function loadServiceAccount(): Promise<ServiceAccount> {
  const raw = process.env.GSC_SERVICE_ACCOUNT_JSON
    ? process.env.GSC_SERVICE_ACCOUNT_JSON
    : process.env.GSC_KEY_FILE
      ? await readFile(process.env.GSC_KEY_FILE, 'utf8')
      : null
  if (!raw) {
    throw new Error('Set GSC_SERVICE_ACCOUNT_JSON (key JSON) or GSC_KEY_FILE (path to the key).')
  }
  let parsed: Partial<ServiceAccount>
  try {
    parsed = JSON.parse(raw)
  } catch {
    // Don't echo the value: it is a secret
    throw new Error('The service-account key is not valid JSON.')
  }
  if (!parsed.client_email || !parsed.private_key) {
    throw new Error('The service-account key is missing client_email or private_key.')
  }
  return { client_email: parsed.client_email, private_key: parsed.private_key }
}

function base64url(input: string | Buffer) {
  return Buffer.from(input).toString('base64url')
}

async function accessToken(account: ServiceAccount, scope: string): Promise<string> {
  const now = Math.floor(Date.now() / 1000)
  const header = base64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))
  const claims = base64url(
    JSON.stringify({ iss: account.client_email, scope, aud: TOKEN_URL, iat: now, exp: now + 3600 }),
  )
  const signature = createSign('RSA-SHA256').update(`${header}.${claims}`).sign(account.private_key)
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion: `${header}.${claims}.${base64url(signature)}`,
    }),
  })
  if (!res.ok) throw new Error(`Token request failed: ${res.status} ${await res.text()}`)
  return ((await res.json()) as { access_token: string }).access_token
}

async function api<T>(token: string, path: string, body?: unknown): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!res.ok) throw new Error(`Search Console API ${path}: ${res.status} ${await res.text()}`)
  return (await res.json()) as T
}

async function resolveSite(token: string): Promise<string> {
  if (process.env.GSC_SITE_URL) return process.env.GSC_SITE_URL
  const { siteEntry = [] } = await api<{ siteEntry?: Array<{ siteUrl: string }> }>(token, '/sites')
  const sites = siteEntry.map((s) => s.siteUrl).filter((url) => url.includes('plotrai.in'))
  // Prefer the domain property: it covers http/https and www
  const site = sites.find((url) => url.startsWith('sc-domain:')) ?? sites[0]
  if (!site) {
    throw new Error(
      'The service account cannot see a plotrai.in property. Add its client_email as a user in Search Console.',
    )
  }
  return site
}

async function fetchRows(token: string, site: string, start: string, end: string): Promise<GscRow[]> {
  const rows: GscRow[] = []
  for (let startRow = 0; ; startRow += ROW_LIMIT) {
    const res = await api<{
      rows?: Array<{ keys: [string, string]; clicks: number; impressions: number; ctr: number; position: number }>
    }>(token, `/sites/${encodeURIComponent(site)}/searchAnalytics/query`, {
      startDate: start,
      endDate: end,
      dimensions: ['query', 'page'],
      rowLimit: ROW_LIMIT,
      startRow,
    })
    const batch = res.rows ?? []
    for (const r of batch) {
      rows.push({
        query: r.keys[0],
        page: r.keys[1],
        clicks: r.clicks,
        impressions: r.impressions,
        ctr: r.ctr,
        position: r.position,
      })
    }
    if (batch.length < ROW_LIMIT) return rows
  }
}

/** An error whose message is already safe to print and write into the report. */
class GaError extends Error {}

async function gaRunReportPage(
  token: string,
  propertyId: string,
  period: Period,
  query: RunReportQuery,
): Promise<RunReportResponse> {
  const res = await fetch(`${GA_API}/properties/${encodeURIComponent(propertyId)}:runReport`, {
    method: 'POST',
    headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
    body: JSON.stringify(runReportBody(period, query)),
  })
  if (!res.ok) throw new GaError(safeErrorMessage(res.status, await res.text()))
  return (await res.json()) as RunReportResponse
}

async function gaRunReport(token: string, propertyId: string, period: Period, query: RunReportQuery) {
  return parseRunReport(await gaRunReportPage(token, propertyId, period, query))
}

/** Every row of a dimension report, paging with offset until rowCount (capped). */
async function gaRunReportAll(token: string, propertyId: string, period: Period, query: Omit<RunReportQuery, 'limit' | 'offset'>) {
  const rows: GaRow[] = []
  for (let page = 0; page < GA_MAX_PAGES; page++) {
    const res = await gaRunReportPage(token, propertyId, period, {
      ...query,
      limit: GA_PAGE_SIZE,
      offset: page * GA_PAGE_SIZE,
    })
    const batch = parseRunReport(res)
    rows.push(...batch)
    if (batch.length < GA_PAGE_SIZE || rows.length >= (res.rowCount ?? 0)) break
  }
  return rows
}

/** The Google Analytics section, or an "unavailable" line. Never throws. */
async function gaSection(
  account: ServiceAccount,
  current: Period,
  previous: Period,
  gscRows: ReadonlyArray<GscRow>,
): Promise<string> {
  const propertyId = process.env.GA_PROPERTY_ID || DEFAULT_GA_PROPERTY_ID
  try {
    const token = await accessToken(account, GA_SCOPE)
    const run = (period: Period, query: RunReportQuery) => gaRunReport(token, propertyId, period, query)
    const totalsBody = { metrics: ['activeUsers', 'newUsers', 'sessions', 'engagedSessions'] }
    const channelBody = { dimensions: ['sessionDefaultChannelGroup'], metrics: ['sessions'], limit: 50 }
    const [totalsNow, totalsBefore, channelsNow, channelsBefore, landing, countries] = await Promise.all([
      run(current, totalsBody),
      run(previous, totalsBody),
      run(current, channelBody),
      run(previous, channelBody),
      gaRunReportAll(token, propertyId, current, {
        dimensions: ['landingPage'],
        metrics: ['sessions', 'engagementRate', 'userEngagementDuration'],
      }),
      run(current, { dimensions: ['country'], metrics: ['sessions'], limit: 5 }),
    ])
    const landingPages = landingPagesFromRows(landing)
    const { trusted, other } = splitTrustedLandingPages(landingPages, gscRows)
    return buildGaSection({
      propertyId,
      current,
      previous,
      totals: { current: totalsFromRows(totalsNow), previous: totalsFromRows(totalsBefore) },
      channels: compareByDimension(channelsNow, channelsBefore, 'sessionDefaultChannelGroup', 'sessions', 10),
      landingPages: trusted,
      otherLandingPages: other,
      candidates: uiContentCandidates(gscRows, landingPages),
      countries: countriesFromRows(countries, 5),
    })
  } catch (error: unknown) {
    // Token request errors and network errors can carry response text: keep only a short, redacted message
    const reason =
      error instanceof GaError
        ? error.message
        : safeErrorMessage('error', error instanceof Error ? error.message : String(error))
    const line = gaUnavailableLine(reason)
    console.warn(line)
    return `
## Google Analytics

${line}
`
  }
}

async function main() {
  const args = process.argv.slice(2)
  const outIndex = args.indexOf('--out')
  const outDir = outIndex >= 0 ? args[outIndex + 1] : join('reports', 'gsc')

  const account = await loadServiceAccount()
  const token = await accessToken(account, GSC_SCOPE)
  const site = await resolveSite(token)

  const periods = reportPeriods(new Date(), DATA_LAG_DAYS, PERIOD_DAYS)
  const { start, end } = periods.current
  const { start: prevStart, end: prevEnd } = periods.previous

  const [current, previous] = await Promise.all([
    fetchRows(token, site, start, end),
    fetchRows(token, site, prevStart, prevEnd),
  ])

  const report =
    buildReport({
      site,
      current: { start, end, rows: current },
      previous: { start: prevStart, end: prevEnd, rows: previous },
    }) + (await gaSection(account, periods.current, periods.previous, current))

  if (args.includes('--stdout')) {
    process.stdout.write(report)
    return
  }
  await mkdir(outDir, { recursive: true })
  const file = join(outDir, `${end}.md`)
  await writeFile(file, report)
  console.log(`Wrote ${file} (${current.length} rows this period, ${previous.length} before).`)
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error)
  process.exit(1)
})
