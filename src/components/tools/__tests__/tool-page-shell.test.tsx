// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ToolPageShell } from '#/components/tools/tool-page-shell'
import type * as AdsenseModule from '#/lib/adsense'

vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
    select({
      location: { pathname: '/material-calculator' },
      resolvedLocation: { pathname: '/material-calculator' },
      matches: [],
    }),
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => <a href={to}>{children}</a>,
}))

vi.mock('#/lib/adsense', async (importOriginal) => {
  const actual = await importOriginal<typeof AdsenseModule>()
  return {
    ...actual,
    ADSENSE_CLIENT: 'ca-pub-7735887486160202',
    AD_SLOTS: { toolBelowResults: '1234567890' },
  }
})

afterEach(cleanup)

describe('ToolPageShell ad', () => {
  it('renders no ad by default', () => {
    const { container } = render(
      <ToolPageShell title="Material calculator">
        <p>Results</p>
      </ToolPageShell>,
    )
    expect(container.querySelector('ins.adsbygoogle')).toBeNull()
    expect(container.textContent).not.toContain('Advertisement')
  })

  it('renders no ad when showAd is false', () => {
    const { container } = render(
      <ToolPageShell title="Material calculator" showAd={false}>
        <p>Results</p>
      </ToolPageShell>,
    )
    expect(container.querySelector('ins.adsbygoogle')).toBeNull()
  })

  it('renders one ad after the page content when showAd is set', () => {
    const { container } = render(
      <ToolPageShell title="Material calculator" showAd footnote="Sources">
        <p id="content">Results</p>
      </ToolPageShell>,
    )
    const ads = container.querySelectorAll('ins.adsbygoogle')
    expect(ads).toHaveLength(1)
    const content = container.querySelector('#content')!
    // The ad follows the content in document order
    expect(content.compareDocumentPosition(ads[0]) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })
})
