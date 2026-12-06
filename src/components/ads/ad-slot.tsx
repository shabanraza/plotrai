import { useRouterState } from '@tanstack/react-router'
import { useEffect, useRef, useState } from 'react'
import { ensureAdsenseLoader } from '#/components/ads/adsense-loader'
import { ADSENSE_CLIENT, isAdsAllowedPath } from '#/lib/adsense'
import { cn } from '#/lib/utils'

type AdSlotVariant = 'in-content' | 'rail'

interface AdSlotProps {
  /**
   * AdSense ad unit ID (AdSense → Ads → By ad unit), e.g. "1234567890". Without it nothing renders,
   * so pages can rely on Auto ads from the AdSense UI instead.
   */
  slot?: string
  /**
   * in-content reserves 250px (inside articles and tool pages); rail reserves 300px and renders
   * only at lg (≥1024px) widths, where the blog's right rail is visible.
   */
  variant?: AdSlotVariant
  className?: string
}

declare global {
  interface Window {
    adsbygoogle?: Array<Record<string, never>>
  }
}

const MIN_HEIGHT: Record<AdSlotVariant, string> = {
  'in-content': 'min-h-[250px]',
  rail: 'min-h-[300px]',
}

const DESKTOP_QUERY = '(min-width: 1024px)'

/** Client-only media query; false during SSR and until the effect runs. */
function useMediaQuery(query: string, enabled: boolean): boolean {
  const [matches, setMatches] = useState(false)
  useEffect(() => {
    if (!enabled || typeof window.matchMedia !== 'function') return
    const mq = window.matchMedia(query)
    setMatches(mq.matches)
    const onChange = (e: MediaQueryListEvent) => setMatches(e.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query, enabled])
  return matches
}

/**
 * One responsive AdSense display unit, labelled "Advertisement" so it can't be mistaken for content.
 * Reserves its height up front to avoid layout shift, and hides itself (label included) if AdSense
 * reports it unfilled (see .ad-slot in styles.css). Renders nothing when AdSense isn't configured
 * for this build or no slot ID is given.
 */
export function AdSlot({ slot, variant = 'in-content', className }: AdSlotProps) {
  // A new unit per page: client-side navigation between two pages of the same route keeps this
  // component mounted, and an <ins> that has already been filled can't be pushed again.
  const pathname = useRouterState({
    select: (s) => s.resolvedLocation?.pathname ?? s.location.pathname,
  })
  const isDesktop = useMediaQuery(DESKTOP_QUERY, variant === 'rail')
  if (!ADSENSE_CLIENT || !slot) return null
  if (variant === 'rail' && !isDesktop) return null
  return (
    <AdUnit
      key={pathname}
      client={ADSENSE_CLIENT}
      slot={slot}
      pathname={pathname}
      variant={variant}
      className={className}
    />
  )
}

function AdUnit({
  client,
  slot,
  pathname,
  variant,
  className,
}: {
  client: string
  slot: string
  pathname: string
  variant: AdSlotVariant
  className?: string
}) {
  const insRef = useRef<HTMLModElement>(null)
  const pushed = useRef(false)

  useEffect(() => {
    const ins = insRef.current
    // StrictMode runs effects twice; AdSense marks an <ins> it has processed with
    // data-adsbygoogle-status. Either guard stops a second push for the same element.
    if (!ins || pushed.current || ins.dataset.adsbygoogleStatus) return
    // Hidden (zero width): pushing would only log "availableWidth=0"; leave it for a later mount.
    if (ins.offsetWidth === 0) return
    // Never push where the loader isn't allowed; otherwise make sure it's on the page first.
    if (!isAdsAllowedPath(pathname) || !ensureAdsenseLoader(client)) return
    pushed.current = true
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      // Blocked by an ad blocker: leave the reserved space empty
    }
  }, [client, pathname])

  return (
    <aside aria-label="Advertisement" className={cn('ad-slot flex w-full flex-col gap-2', className)}>
      <span className="text-xs text-[var(--muted-foreground)]">Advertisement</span>
      <div className={cn('w-full', MIN_HEIGHT[variant])}>
        <ins
          ref={insRef}
          className="adsbygoogle block w-full"
          data-ad-client={client}
          data-ad-slot={slot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      </div>
    </aside>
  )
}
