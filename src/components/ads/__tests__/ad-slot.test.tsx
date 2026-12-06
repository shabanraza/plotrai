// @vitest-environment jsdom
import { StrictMode } from 'react'
import { act, cleanup, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { AdSlot } from '#/components/ads/ad-slot'
import { AdsenseLoader } from '#/components/ads/adsense-loader'
import { ADSENSE_LOADER_ID } from '#/lib/adsense'
import type * as AdsenseModule from '#/lib/adsense'

const router = vi.hoisted(() => ({
  pathname: '/blog/example',
  matches: [] as Array<{ status: string; globalNotFound?: boolean }>,
}))
const config = vi.hoisted(() => ({ client: 'ca-pub-7735887486160202' as string | null }))

vi.mock('@tanstack/react-router', () => ({
  useRouterState: ({ select }: { select: (s: unknown) => unknown }) =>
    select({
      location: { pathname: router.pathname },
      resolvedLocation: { pathname: router.pathname },
      matches: router.matches,
    }),
}))

vi.mock('#/lib/adsense', async (importOriginal) => {
  const actual = await importOriginal<typeof AdsenseModule>()
  return {
    ...actual,
    get ADSENSE_CLIENT() {
      return config.client
    },
  }
})

let width = 300
let desktop = true

function pushes() {
  return (window.adsbygoogle ?? []).length
}

function loader() {
  return document.getElementById(ADSENSE_LOADER_ID) as HTMLScriptElement | null
}

beforeEach(() => {
  router.pathname = '/blog/example'
  router.matches = []
  config.client = 'ca-pub-7735887486160202'
  width = 300
  desktop = true
  window.adsbygoogle = []
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
    configurable: true,
    get: () => width,
  })
  window.matchMedia = ((query: string) => ({
    matches: desktop,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
})

afterEach(() => {
  cleanup()
  document.head.querySelectorAll(`#${ADSENSE_LOADER_ID}`).forEach((el) => el.remove())
})

describe('AdSlot rendering', () => {
  it('renders nothing when AdSense is not configured', () => {
    config.client = null
    const { container } = render(<AdSlot slot="1234567890" />)
    expect(container.innerHTML).toBe('')
    expect(pushes()).toBe(0)
  })

  it('renders nothing without a slot ID, leaving the page to Auto ads', () => {
    const { container } = render(<AdSlot />)
    expect(container.innerHTML).toBe('')
  })

  it('renders a labelled responsive unit with reserved in-content height', () => {
    const { container } = render(<AdSlot slot="1234567890" />)
    const html = container.innerHTML
    expect(container.querySelector('.ad-slot')).not.toBeNull()
    expect(html).toContain('>Advertisement</span>')
    expect(html).not.toContain('uppercase')
    expect(html).toContain('min-h-[250px]')
    const ins = container.querySelector('ins.adsbygoogle')!
    expect(ins.getAttribute('data-ad-client')).toBe('ca-pub-7735887486160202')
    expect(ins.getAttribute('data-ad-slot')).toBe('1234567890')
    expect(ins.getAttribute('data-ad-format')).toBe('auto')
    expect(ins.getAttribute('data-full-width-responsive')).toBe('true')
  })

  it('renders the rail unit only on desktop widths, reserving 300px', () => {
    desktop = false
    const mobile = render(<AdSlot slot="1234567890" variant="rail" />)
    expect(mobile.container.innerHTML).toBe('')
    expect(pushes()).toBe(0)
    mobile.unmount()

    desktop = true
    const { container } = render(<AdSlot slot="1234567890" variant="rail" />)
    expect(container.innerHTML).toContain('min-h-[300px]')
    expect(pushes()).toBe(1)
  })
})

describe('AdSlot push behaviour', () => {
  it('pushes exactly once under StrictMode and loads the AdSense script once', () => {
    render(
      <StrictMode>
        <AdSlot slot="1234567890" />
      </StrictMode>,
    )
    expect(pushes()).toBe(1)
    expect(document.querySelectorAll(`#${ADSENSE_LOADER_ID}`)).toHaveLength(1)
    expect(loader()!.src).toBe(
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-7735887486160202',
    )
    expect(loader()!.async).toBe(true)
    expect(loader()!.crossOrigin).toBe('anonymous')
  })

  it('pushes again for a new unit when the pathname changes', () => {
    const view = render(<AdSlot slot="1234567890" />)
    expect(pushes()).toBe(1)
    router.pathname = '/blog/another-article'
    view.rerender(<AdSlot slot="1234567890" />)
    expect(pushes()).toBe(2)
    view.rerender(<AdSlot slot="1234567890" />)
    expect(pushes()).toBe(2)
  })

  it('does not push into an <ins> AdSense has already processed', () => {
    const status = vi.spyOn(HTMLElement.prototype, 'dataset', 'get').mockReturnValue({
      adsbygoogleStatus: 'done',
    } as unknown as DOMStringMap)
    render(<AdSlot slot="1234567890" />)
    expect(pushes()).toBe(0)
    status.mockRestore()
  })

  it('does not push while the unit has no width (hidden)', () => {
    width = 0
    render(<AdSlot slot="1234567890" />)
    expect(pushes()).toBe(0)
  })

  it('does not push or load the script on an excluded page', () => {
    router.pathname = '/privacy-policy'
    render(<AdSlot slot="1234567890" />)
    expect(pushes()).toBe(0)
    expect(loader()).toBeNull()
  })
})

describe('AdsenseLoader', () => {
  it('injects the loader after hydration on content pages', () => {
    render(<AdsenseLoader />)
    expect(loader()).not.toBeNull()
  })

  it('injects nothing when AdSense is not configured', () => {
    config.client = null
    render(<AdsenseLoader />)
    expect(loader()).toBeNull()
  })

  it.each(['/privacy-policy', '/terms', '/disclaimer', '/contact', '/about'])(
    'skips the excluded page %s',
    (path) => {
      router.pathname = path
      render(<AdsenseLoader />)
      expect(loader()).toBeNull()
    },
  )

  it('skips not-found and error pages', () => {
    router.matches = [{ status: 'success' }, { status: 'notFound' }]
    const notFound = render(<AdsenseLoader />)
    expect(loader()).toBeNull()
    notFound.unmount()

    router.matches = [{ status: 'success', globalNotFound: true }]
    const globalNotFound = render(<AdsenseLoader />)
    expect(loader()).toBeNull()
    globalNotFound.unmount()

    router.matches = [{ status: 'error' }]
    render(<AdsenseLoader />)
    expect(loader()).toBeNull()
  })

  it('loads once when navigating to an allowed page from an excluded one', () => {
    router.pathname = '/terms'
    const view = render(<AdsenseLoader />)
    expect(loader()).toBeNull()
    router.pathname = '/material-calculator'
    act(() => view.rerender(<AdsenseLoader />))
    expect(document.querySelectorAll(`#${ADSENSE_LOADER_ID}`)).toHaveLength(1)
  })
})
