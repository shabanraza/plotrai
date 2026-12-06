import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@tanstack/react-router', () => ({
  useRouterState: () => '/blog/example',
}))

async function loadAdSlot(client: string) {
  vi.resetModules()
  vi.stubEnv('VITE_ADSENSE_CLIENT', client)
  return (await import('#/components/ads/ad-slot')).AdSlot
}

afterEach(() => {
  vi.unstubAllEnvs()
})

describe('AdSlot', () => {
  it('renders nothing when AdSense is not configured', async () => {
    const AdSlot = await loadAdSlot('')
    expect(renderToStaticMarkup(<AdSlot slot="1234567890" />)).toBe('')
  })

  it('renders nothing without a slot ID, leaving the page to Auto ads', async () => {
    const AdSlot = await loadAdSlot('ca-pub-7735887486160202')
    expect(renderToStaticMarkup(<AdSlot />)).toBe('')
  })

  it('renders a labelled responsive unit with reserved in-content height', async () => {
    const AdSlot = await loadAdSlot('ca-pub-7735887486160202')
    const html = renderToStaticMarkup(<AdSlot slot="1234567890" />)
    expect(html).toContain('>Advertisement</span>')
    expect(html).not.toContain('uppercase')
    expect(html).toContain('min-h-[250px]')
    expect(html).toContain('class="adsbygoogle block w-full"')
    expect(html).toContain('data-ad-client="ca-pub-7735887486160202"')
    expect(html).toContain('data-ad-slot="1234567890"')
    expect(html).toContain('data-ad-format="auto"')
    expect(html).toContain('data-full-width-responsive="true"')
  })

  it('reserves 600px for the desktop rail', async () => {
    const AdSlot = await loadAdSlot('ca-pub-7735887486160202')
    expect(renderToStaticMarkup(<AdSlot slot="1234567890" variant="rail" />)).toContain(
      'min-h-[600px]',
    )
  })
})
