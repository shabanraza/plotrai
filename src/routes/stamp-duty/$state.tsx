import { createFileRoute, Link, notFound } from '@tanstack/react-router'
import { Calculator, ExternalLink, ArrowRight } from 'lucide-react'
import { ToolPageShell } from '#/components/tools/tool-page-shell'
import { ToolSection } from '#/components/tools/tool-section'
import { ToolFaq } from '#/components/tools/tool-faq'
import { ToolContext } from '#/components/tools/tool-context'
import { RelatedGuidesSection } from '#/components/blog/related-guides-section'
import { HomeLoanCta } from '#/components/tools/home-loan-cta'
import { Button } from '#/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { Badge } from '#/components/ui/badge'
import {
  STATE_BY_SLUG,
  STATE_CONTENT,
  getStateEntry,
  buildStateFaqs,
  buildStateInsights,
} from '#/data/state-stamp-duty-content'
import { exampleRows, inr, valueLabel } from '#/data/stamp-duty-insights'
import { STAMP_DUTY_LAST_UPDATED } from '#/data/stamp-duty-rates'
import { registrationPercentFor } from '#/lib/stamp-duty'
import { getArticleLinkItem } from '#/data/blog-content'
import { softwareAppLd, faqPageLd } from '#/lib/seo'

export const Route = createFileRoute('/stamp-duty/$state')({
  component: StateStampDutyPage,
  loader: ({ params }) => {
    const content = STATE_BY_SLUG.get(params.state)
    if (!content) throw notFound()
    return { content }
  },
  head: ({ loaderData }) => {
    const content = loaderData?.content
    if (!content) return {}
    const entry = getStateEntry(content.state)
    if (!entry) return {}
    const faqs = buildStateFaqs(content)
    const r = entry.default

    const title = `Stamp Duty in ${content.displayName} 2026: ${r.male}% + ${r.registration}% Registration · Plotr Ai`
    const description = `Stamp duty and registration charges in ${content.displayName} 2026: ${r.male}% for male buyers, ${r.female}% for female buyers, plus ${r.registration}% registration. Free calculator with city-wise breakdown.`

    const ogImage = `https://plotrai.in/og/stamp-duty-${content.slug}.png`

    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: `${content.displayName} Stamp Duty Calculator 2026` },
        { property: 'og:description', content: description },
        { property: 'og:image', content: ogImage },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:url', content: `https://plotrai.in/stamp-duty/${content.slug}` },
        { property: 'og:type', content: 'website' },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:image', content: ogImage },
      ],
      links: [
        {
          rel: 'canonical',
          href: `https://plotrai.in/stamp-duty/${content.slug}`,
        },
      ],
      scripts: [
        softwareAppLd({
          name: `${content.displayName} Stamp Duty Calculator`,
          description: `Free stamp duty + registration calculator for ${content.displayName} with male, female, and joint buyer rates.`,
          path: `/stamp-duty/${content.slug}`,
          category: 'FinanceApplication',
        }),
        faqPageLd(faqs),
      ],
    }
  },
})

function StateStampDutyPage() {
  const { content } = Route.useLoaderData()
  const entry = getStateEntry(content.state)
  if (!entry) return null

  const r = entry.default
  const faqs = buildStateFaqs(content)
  const womenSavings = r.male - r.female
  const regFemale = registrationPercentFor(entry.state, r, 'female')
  const examples = exampleRows(entry)
  const insights = buildStateInsights(content)

  // Other states for cross-linking — show 6 alphabetically nearest
  const otherStates = STATE_CONTENT.filter((s) => s.slug !== content.slug).slice(0, 8)

  return (
    <ToolPageShell
      breadcrumb={[
        { label: 'Tools', href: '/' },
        { label: 'Stamp duty', href: '/stamp-duty-calculator' },
        { label: content.displayName },
      ]}
      eyebrow={{ icon: Calculator, label: `Stamp Duty · ${content.displayName}` }}
      title={`${content.displayName} stamp duty calculator 2026`}
      tagline={`Stamp duty + registration rates for ${content.displayName}, with male, female, and joint buyer breakdowns. Updated ${STAMP_DUTY_LAST_UPDATED}.`}
      variant="single-column"
      showAd
      footnote={
        content.lastVerified
          ? `Last verified: ${content.lastVerified}, against the sources listed on this page. Always cross-check with the local sub-registrar office before legal documents.`
          : content.rateSources
          ? `Rates checked ${STAMP_DUTY_LAST_UPDATED} against the published sources listed on this page; ${content.displayName} does not publish a rate table online. Always cross-check with the local sub-registrar office before legal documents.`
          : `Rates last refreshed ${STAMP_DUTY_LAST_UPDATED} from ${content.igrPortal?.label ?? 'state IGR portal'}. Always cross-check with the local sub-registrar office before legal documents.`
      }
    >
      <div className="flex flex-col gap-14">
        <ToolSection number="01" label="Rates at a glance" rule={false}>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Buyer category</TableHead>
                  <TableHead className="text-right">Stamp duty</TableHead>
                  <TableHead className="text-right">Registration</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                <TableRow>
                  <TableCell className="font-medium">Male / individual</TableCell>
                  <TableCell className="text-right tabular-nums">{r.male}%</TableCell>
                  <TableCell className="text-right tabular-nums">{r.registration}%</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">
                    {(r.male + r.registration).toFixed(2)}%
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">
                    Female{' '}
                    {womenSavings > 0 && (
                      <Badge variant="secondary" className="ml-2 font-mono text-[10px]">
                        −{womenSavings.toFixed(2)}%
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{r.female}%</TableCell>
                  <TableCell className="text-right tabular-nums">{regFemale}%</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">
                    {(r.female + regFemale).toFixed(2)}%
                  </TableCell>
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Joint (male + female)</TableCell>
                  <TableCell className="text-right tabular-nums">{r.joint}%</TableCell>
                  <TableCell className="text-right tabular-nums">{r.registration}%</TableCell>
                  <TableCell className="text-right tabular-nums font-semibold">
                    {(r.joint + r.registration).toFixed(2)}%
                  </TableCell>
                </TableRow>
              </TableBody>
            </Table>
          </div>
          {r.note && (
            <p className="mt-3 text-sm text-[var(--muted-foreground)]">
              <span className="font-medium text-[var(--foreground)]">Note: </span>
              {r.note}
            </p>
          )}
        </ToolSection>

        {entry.cities && entry.cities.length > 0 && (
          <ToolSection number="02" label="City-wise breakdown">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>City</TableHead>
                    <TableHead className="text-right">Male</TableHead>
                    <TableHead className="text-right">Female</TableHead>
                    <TableHead className="text-right">Registration</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {entry.cities.map((c) => (
                    <TableRow key={c.city}>
                      <TableCell className="font-medium">{c.city}</TableCell>
                      <TableCell className="text-right tabular-nums">{c.rates.male}%</TableCell>
                      <TableCell className="text-right tabular-nums">{c.rates.female}%</TableCell>
                      <TableCell className="text-right tabular-nums">
                        {c.rates.registration}%
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </ToolSection>
        )}

        <ToolSection
          label="What you pay at common prices"
          description={`Stamp duty plus registration in ${content.displayName}, worked out with the same rules as our stamp duty calculator.`}
        >
          <div className="flex flex-col gap-4">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Property value</TableHead>
                    <TableHead className="text-right">Male</TableHead>
                    <TableHead className="text-right">Female</TableHead>
                    <TableHead className="text-right">Joint</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {examples.map((row) => (
                    <TableRow key={row.value}>
                      <TableCell className="font-medium">{valueLabel(row.value)}</TableCell>
                      <TableCell className="text-right tabular-nums">{inr(row.male.total)}</TableCell>
                      <TableCell className="text-right tabular-nums">{inr(row.female.total)}</TableCell>
                      <TableCell className="text-right tabular-nums">{inr(row.joint.total)}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <div className="flex max-w-[68ch] flex-col gap-3 text-base leading-relaxed text-[var(--foreground)]/80">
              {insights.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
          </div>
        </ToolSection>

        <ToolSection number="03" label="Run a custom calculation">
          <div className="flex flex-col gap-4 rounded-xl bg-[var(--muted)] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-col gap-1">
              <p className="text-base font-semibold text-[var(--foreground)]">
                Calculate stamp duty for your exact property value
              </p>
              <p className="text-sm text-[var(--muted-foreground)]">
                Use the full calculator to enter your agreement value and get exact rupee figures
                for {content.displayName}.
              </p>
            </div>
            <Button asChild size="lg">
              <Link to="/stamp-duty-calculator">
                Open calculator
                <ArrowRight />
              </Link>
            </Button>
          </div>
        </ToolSection>

        <ToolSection
          number="04"
          label="Total cost of buying"
          description={`Stamp duty is one part of the bill. Add GST, brokerage, down payment and EMI for ${content.displayName}.`}
        >
          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-4 rounded-xl bg-[var(--muted)] p-5 sm:flex-row sm:items-center sm:justify-between">
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--muted-foreground)]">
                Banks don&apos;t finance stamp duty or registration. See the full cash you need
                upfront and your monthly EMI.
              </p>
              <Button asChild variant="outline">
                <Link to="/home-buying-cost-calculator">
                  Home buying cost calculator
                  <ArrowRight data-icon="inline-end" />
                </Link>
              </Button>
            </div>
            <HomeLoanCta source={`stamp-duty-${content.slug}`} />
          </div>
        </ToolSection>

        <ToolContext title={`How stamp duty works in ${content.displayName}`}>
          {content.extraContext?.map((p: string, i: number) => <p key={i}>{p}</p>)}
          <p>
            Stamp duty in {content.displayName} is calculated on the higher of (a) the agreement
            value declared in the sale deed, or (b) the state ready-reckoner / circle rate for that
            locality. Whichever is higher becomes the taxable base.{' '}
            {content.igrPortal && (
              <>
                For the official rate sheet and online e-stamp generation, visit the{' '}
                <a
                  href={content.igrPortal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[var(--brand)] hover:underline"
                >
                  {content.igrPortal.label}
                  <ExternalLink className="size-3" />
                </a>{' '}
                portal.
              </>
            )}
          </p>
          {content.rateSources && (
            <p>
              Rates on this page were checked against:{' '}
              {content.rateSources.map((s, i) => (
                <span key={s.label}>
                  {i > 0 && ', '}
                  {s.url ? (
                    <a
                      href={s.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--brand)] hover:underline"
                    >
                      {s.label}
                      <ExternalLink className="size-3" />
                    </a>
                  ) : (
                    s.label
                  )}
                </span>
              ))}
            </p>
          )}
        </ToolContext>

        <RelatedGuidesSection
          items={([
            'stamp-duty-registration-charges-india',
            'circle-rate-vs-market-rate',
            'property-document-checklist',
          ] as const).map(getArticleLinkItem)}
          description={`Use these buyer-side guides to understand the wider transaction costs around ${content.displayName} registration.`}
        />

        <ToolFaq items={faqs} />

        <ToolSection number="MORE" label="Stamp duty in other states">
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {otherStates.map((s) => (
              <Link
                key={s.slug}
                to="/stamp-duty/$state"
                params={{ state: s.slug }}
                className="flex items-center justify-between rounded-lg bg-[var(--muted)] px-3 py-2.5 text-sm text-[var(--foreground)] transition-colors hover:bg-[var(--brand-light)]"
              >
                {s.displayName}
                <ArrowRight className="size-3.5 text-[var(--muted-foreground)]" />
              </Link>
            ))}
          </div>
        </ToolSection>
      </div>
    </ToolPageShell>
  )
}
