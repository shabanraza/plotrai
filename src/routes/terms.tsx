import { createFileRoute } from '@tanstack/react-router'
import { FileText } from 'lucide-react'
import { ToolPageShell } from '#/components/tools/tool-page-shell'
import { ToolSection } from '#/components/tools/tool-section'
import { canonicalLink } from '#/lib/seo'

export const Route = createFileRoute('/terms')({
  component: TermsPage,
  head: () => ({
    meta: [
      { title: 'Terms of Use · Plotr Ai' },
      {
        name: 'description',
        content:
          'Terms of use for Plotr Ai calculators, Vastu tools, construction estimates, and property planning content.',
      },
    ],
    links: [canonicalLink('/terms')],
  }),
})

function TermsPage() {
  return (
    <ToolPageShell
      breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Terms' }]}
      eyebrow={{ icon: FileText, label: 'Terms' }}
      title="Terms of use"
      tagline="The basic rules for using Plotr Ai’s free calculators and home-planning tools."
      variant="reading"
      footnote="Last updated 6 December 2026."
    >
      <div className="flex flex-col gap-8">
        <ToolSection number="01" label="Use of tools" rule={false}>
          <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
            Plotr Ai tools are provided for planning and educational use. You
            may use the calculators for personal property budgeting,
            construction planning, and comparison work, but the outputs are not
            professional advice.
          </p>
        </ToolSection>

        <ToolSection number="02" label="No warranty">
          <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
            Rates, tax rules, municipal formulas, and construction costs can
            change. We try to keep sources current, but we do not guarantee that
            any estimate is complete, legally binding, or accepted by an
            authority.
          </p>
        </ToolSection>

        <ToolSection number="03" label="Responsible use">
          <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
            Do not upload files you do not have rights to use. Do not rely on
            Plotr Ai as the only source for legal, tax, design, safety,
            structural, or municipal decisions.
          </p>
        </ToolSection>

        <ToolSection label="Third-party advertising">
          <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
            Plotr Ai is free to use and shows ads served by Google AdSense and
            its partners. Ads are labelled “Advertisement”. We don’t choose
            individual ads and don’t endorse the advertisers, products, or
            services shown. Any dealings you have with an advertiser are
            between you and that advertiser. How ads use cookies is explained
            in our privacy policy.
          </p>
        </ToolSection>

        <ToolSection label="Third-party websites">
          <p className="text-sm leading-relaxed text-[var(--muted-foreground)]">
            Ads, source links, and partner links can take you to websites we
            don’t control. We aren’t responsible for their content, accuracy,
            privacy practices, or availability. Read their terms and privacy
            policies before sharing information with them.
          </p>
        </ToolSection>
      </div>
    </ToolPageShell>
  )
}
