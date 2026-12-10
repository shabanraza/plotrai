// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { HisaabkroCta, hisaabkroUrl } from '#/components/tools/hisaabkro-cta'

vi.mock('#/lib/track', () => ({ track: vi.fn() }))

afterEach(cleanup)

describe('HisaabkroCta', () => {
  it('tags the link so HisaabKro can see which quote tool sent the visitor', () => {
    const url = new URL(hisaabkroUrl('painting'))
    expect(url.origin).toBe('https://hisaabkro.in')
    expect(url.searchParams.get('utm_source')).toBe('plotrai')
    expect(url.searchParams.get('utm_medium')).toBe('referral')
    expect(url.searchParams.get('utm_campaign')).toBe('quote_tools')
    expect(url.searchParams.get('utm_content')).toBe('painting')
  })

  it('labels the promotion as our own product and opens in a new tab', () => {
    const { getByRole, getByText } = render(<HisaabkroCta tool="boq" />)
    const link = getByRole('link', { name: /try hisaabkro free/i })
    expect(link.getAttribute('href')).toBe(hisaabkroUrl('boq'))
    expect(link.getAttribute('target')).toBe('_blank')
    expect(getByText('From the makers of Plotr Ai.')).toBeTruthy()
  })
})
