import { useRouterState } from '@tanstack/react-router'
import { useEffect, useRef } from 'react'
import { ADSENSE_CLIENT } from '#/lib/adsense'
import { cn } from '#/lib/utils'

type AdSlotVariant = 'in-content' | 'rail'

interface AdSlotProps {
  /**
   * AdSense ad unit ID (AdSense → Ads → By ad unit), e.g. "1234567890". Without it nothing renders,
   * so pages can rely on Auto ads from the AdSense UI instead.
   */
  slot?: string
  /** in-content reserves 250px (inside articles and tool pages); rail reserves 600px (desktop sidebar). */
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
  rail: 'min-h-[600px]',
}

/**
 * One responsive AdSense display unit, labelled "Advertisement" so it can't be mistaken for content.
 * Reserves its height up front to avoid layout shift. Renders nothing when AdSense isn't configured
 * for this build or no slot ID is given.
 */
export function AdSlot({ slot, variant = 'in-content', className }: AdSlotProps) {
  // A new unit per page: client-side navigation between two pages of the same route keeps this
  // component mounted, and an <ins> that has already been filled can't be pushed again.
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  if (!ADSENSE_CLIENT || !slot) return null
  return (
    <AdUnit
      key={pathname}
      client={ADSENSE_CLIENT}
      slot={slot}
      variant={variant}
      className={className}
    />
  )
}

function AdUnit({
  client,
  slot,
  variant,
  className,
}: {
  client: string
  slot: string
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
    pushed.current = true
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      // Blocked by an ad blocker, or no fill: leave the reserved space empty
    }
  }, [])

  return (
    <aside aria-label="Advertisement" className={cn('flex w-full flex-col gap-2', className)}>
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
