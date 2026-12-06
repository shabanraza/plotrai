import { createFileRoute, Link } from '@tanstack/react-router'
import { ShieldCheck } from 'lucide-react'
import { ToolPageShell } from '#/components/tools/tool-page-shell'
import { ToolSection } from '#/components/tools/tool-section'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '#/components/ui/table'
import { canonicalLink } from '#/lib/seo'

export const Route = createFileRoute('/privacy-policy')({
  component: PrivacyPolicyPage,
  head: () => ({
    meta: [
      { title: 'Privacy Policy · Plotr Ai' },
      {
        name: 'description',
        content:
          'Privacy policy for Plotr Ai: what we collect, Google Analytics and Google AdSense cookies, how to opt out of personalised ads, consent, and your rights under India’s DPDP Act 2023.',
      },
    ],
    links: [canonicalLink('/privacy-policy')],
  }),
})

const LAST_UPDATED = '6 December 2026'

interface CookieRow {
  name: string
  setBy: string
  purpose: string
}

const COOKIES: ReadonlyArray<CookieRow> = [
  {
    name: 'theme',
    setBy: 'Plotr Ai (browser local storage)',
    purpose: 'Remembers whether you chose light, dark or automatic mode.',
  },
  {
    name: 'Render session token',
    setBy: 'Plotr Ai (browser local storage)',
    purpose: 'Keeps track of your free AI render credits if you sign up for them.',
  },
  {
    name: '_ga, _ga_<ID>',
    setBy: 'Google Analytics',
    purpose: 'Counts visits and tells apart returning visitors so we can see which pages and tools are used.',
  },
  {
    name: '__gads, __gpi, __eoi',
    setBy: 'Google AdSense (plotrai.in)',
    purpose: 'Measures ad delivery, limits how often you see the same ad, and helps prevent ad fraud.',
  },
  {
    name: 'IDE, test_cookie and similar',
    setBy: 'Google advertising (doubleclick.net and other Google domains)',
    purpose: 'Serves ads based on your visits to this and other sites, when personalised ads are allowed.',
  },
]

function PrivacyPolicyPage() {
  return (
    <ToolPageShell
      breadcrumb={[{ label: 'Home', href: '/' }, { label: 'Privacy policy' }]}
      eyebrow={{ icon: ShieldCheck, label: 'Policy' }}
      title="Privacy policy"
      tagline="What Plotr Ai collects, how Google Analytics and Google ads use cookies, and how to opt out or reach us."
      variant="reading"
      footnote={`Last updated ${LAST_UPDATED}. We update this page whenever our analytics, advertising or data-processing tools change.`}
    >
      <div className="flex flex-col gap-8">
        <ToolSection label="Who we are">
          <Body>
            This policy covers plotrai.in (“Plotr Ai”, “we”, “us”), a free set of property and
            home-building calculators for India. To ask about your data, use the{' '}
            <InternalLink to="/contact">contact page</InternalLink> or email{' '}
            <ExternalLink href="mailto:contact@plotrai.in">contact@plotrai.in</ExternalLink>.
          </Body>
        </ToolSection>

        <ToolSection label="Information we collect">
          <Body>
            Most calculator inputs are processed in your browser and are not saved with your name.
            We collect personal data only in these cases:
          </Body>
          <List
            items={[
              'Early lists and render credits: if you join an early list (for example, for client quotes on the construction cost or material calculator) or sign up for free AI render credits, we store the email or mobile number you give, your answers to the short questions, the page you signed up from, and a one-way hash of your IP address to stop spam.',
              'Anonymous AI renders: if you use an AI render tool without signing up, we store a one-way hash of your IP address and how many renders it used that day, only to enforce the free daily limit. We never store the IP address itself.',
              'Usage events: when you use a tool (for example, run a calculation, open the chat or download a quote), we record the event name, the page, a few non-personal details about the action and sometimes a number such as a count or amount, in Cloudflare Workers Analytics Engine. These events contain no names, email addresses, phone numbers or IP addresses.',
              'Image and AI features: files you upload and prompts you type are sent to our AI providers only to produce the result you asked for. Please avoid uploading documents that contain personal details.',
              'Usage data: our analytics and advertising partners receive information such as pages viewed, device and browser type, approximate location, referring site and an online identifier (a cookie or device ID).',
              'Technical logs: our hosting provider, Cloudflare, processes IP addresses and request details to deliver the site and protect it from abuse.',
            ]}
          />
          <Body>
            We use your contact details only to tell you when the feature you signed up for is ready,
            or to run the credits you signed up for. We don’t sell your personal data.
          </Body>
        </ToolSection>

        <ToolSection label="Cookies and similar technologies">
          <Body>
            Cookies are small files stored by your browser. We and our partners use the cookies and
            browser storage below. Google may change its cookie names over time; Google’s{' '}
            <ExternalLink href="https://policies.google.com/technologies/cookies">
              cookie list
            </ExternalLink>{' '}
            is the up-to-date reference.
          </Body>
          <div className="overflow-x-auto">
            <Table className="min-w-[520px]">
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Set by</TableHead>
                  <TableHead>Purpose</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {COOKIES.map((cookie) => (
                  <TableRow key={cookie.name}>
                    <TableCell className="align-top font-medium whitespace-normal">
                      {cookie.name}
                    </TableCell>
                    <TableCell className="align-top whitespace-normal text-[var(--foreground)]/80">
                      {cookie.setBy}
                    </TableCell>
                    <TableCell className="align-top whitespace-normal text-[var(--foreground)]/80">
                      {cookie.purpose}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </ToolSection>

        <ToolSection label="Google Analytics">
          <Body>
            We use Google Analytics to understand how many people visit, which pages and tools they
            use, and how they found us. Google Analytics sets cookies and receives your IP address,
            which Google uses to estimate your approximate location. We don’t send your name, email
            or phone number to Google Analytics. You can block it with Google’s{' '}
            <ExternalLink href="https://tools.google.com/dlpage/gaoptout">
              Analytics opt-out browser add-on
            </ExternalLink>
            .
          </Body>
        </ToolSection>

        <ToolSection label="Advertising">
          <Body>
            Plotr Ai is free because it shows ads served by Google AdSense. In particular:
          </Body>
          <List
            items={[
              'Third-party vendors, including Google, use cookies to serve ads based on a user’s prior visits to this website or other websites.',
              'Google’s use of advertising cookies enables it and its partners to serve ads to our users based on their visit to this site and/or other sites on the internet.',
              'Ads may be personalised (based on your interests) or non-personalised (based on the page you are reading and your general location), depending on your choices and where you are.',
            ]}
          />
          <Body>
            Read{' '}
            <ExternalLink href="https://policies.google.com/technologies/partner-sites">
              how Google uses information from sites or apps that use its services
            </ExternalLink>
            .
          </Body>
        </ToolSection>

        <ToolSection label="Opting out of personalised ads">
          <List
            items={[
              <>
                Turn off personalised advertising from Google in{' '}
                <ExternalLink href="https://adssettings.google.com">Google Ads Settings</ExternalLink>
                .
              </>,
              <>
                Opt out of personalised ads from other participating third-party vendors at{' '}
                <ExternalLink href="https://www.aboutads.info/choices">
                  www.aboutads.info/choices
                </ExternalLink>{' '}
                or, in Europe,{' '}
                <ExternalLink href="https://www.youronlinechoices.eu">
                  www.youronlinechoices.eu
                </ExternalLink>
                .
              </>,
              'Block or delete cookies in your browser settings. The calculators keep working without cookies and never require signup, though you may still see non-personalised ads.',
            ]}
          />
        </ToolSection>

        <ToolSection label="Consent and withdrawing it">
          <Body>
            Where required by law, visitors in the European Economic Area, the UK and Switzerland
            are asked for consent through a Google-certified consent message. Until they choose,
            Google Analytics and Google ads run with advertising and analytics cookies switched off
            for those visitors.
          </Body>
          <Body>
            Wherever you are, you can manage or withdraw consent at any time: use your browser’s
            cookie controls to block or delete cookies for plotrai.in, turn off personalised ads in
            Google Ads Settings, or use the opt-out links above. Where a consent message is shown,
            its privacy settings link lets you change your choice. To withdraw consent for an early
            list or render credits, or to raise a grievance, contact us through the{' '}
            <InternalLink to="/contact">contact page</InternalLink> and we’ll delete your details.
            Withdrawing consent doesn’t affect processing that happened before.
          </Body>
        </ToolSection>

        <ToolSection label="Who we share data with">
          <Body>We share data only with the service providers that run the site:</Body>
          <List
            items={[
              'Cloudflare, for hosting, our database, security and usage events (Workers Analytics Engine).',
              'Google, for analytics (Google Analytics) and advertising (Google AdSense). Our fonts also load from Google Fonts, which receives your IP address and browser details when it serves them.',
              'Anthropic, to analyse floor plans you upload to the Vastu checker.',
              'OpenRouter and Cloudflare Workers AI, to process images, prompts and chat messages you send to the AI render tools and the chat assistant.',
            ]}
          />
          <Body>
            Product analytics (PostHog) is not currently enabled. If we enable it, we will update
            this policy first.
          </Body>
          <Body>
            We may also disclose data if the law requires it. These providers may process data
            outside India.
          </Body>
        </ToolSection>

        <ToolSection label="How long we keep data">
          <Body>
            We keep early-list and render-credit details for as long as we need them for that
            purpose, or until you ask us to delete them. Analytics and advertising data is kept by
            Google according to its own retention settings and policies.
          </Body>
        </ToolSection>

        <ToolSection label="Your rights under India’s DPDP Act 2023">
          <Body>Under the Digital Personal Data Protection Act, 2023, you have the right to:</Body>
          <List
            items={[
              'get a summary of the personal data we hold about you and how we use it;',
              'have inaccurate or incomplete data corrected, completed or updated;',
              'have your data erased when it is no longer needed, or when you withdraw consent;',
              'withdraw your consent at any time;',
              'nominate another person to exercise these rights if you die or become unable to; and',
              'have your grievances addressed.',
            ]}
          />
          <Body>
            For any request or grievance, write to us through the{' '}
            <InternalLink to="/contact">contact page</InternalLink> or at{' '}
            <ExternalLink href="mailto:contact@plotrai.in">contact@plotrai.in</ExternalLink> with
            “Privacy” in the subject. If you’re not satisfied with our response, you can complain to
            the Data Protection Board of India.
          </Body>
        </ToolSection>

        <ToolSection label="Children">
          <Body>
            Plotr Ai is meant for adults planning property and construction. We don’t knowingly
            collect personal data from anyone under 18 and don’t direct ads at children.
          </Body>
        </ToolSection>

        <ToolSection label="Changes to this policy">
          <Body>
            When we change this policy we update the date below. If a change significantly affects how
            we use your data, we’ll say so on this page.
          </Body>
        </ToolSection>
      </div>
    </ToolPageShell>
  )
}

function Body({ children }: { children: React.ReactNode }) {
  return <p className="text-sm leading-relaxed text-[var(--foreground)]/80">{children}</p>
}

function List({ items }: { items: ReadonlyArray<React.ReactNode> }) {
  return (
    <ul className="flex list-disc flex-col gap-2 pl-5 text-sm leading-relaxed text-[var(--foreground)]/80">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  )
}

function ExternalLink({ href, children }: { href: string; children: React.ReactNode }) {
  const isMail = href.startsWith('mailto:')
  return (
    <a
      href={href}
      {...(isMail ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
      className="text-[var(--brand)] underline-offset-4 hover:underline"
    >
      {children}
    </a>
  )
}

function InternalLink({ to, children }: { to: '/contact'; children: React.ReactNode }) {
  return (
    <Link to={to} className="text-[var(--brand)] underline-offset-4 hover:underline">
      {children}
    </Link>
  )
}
