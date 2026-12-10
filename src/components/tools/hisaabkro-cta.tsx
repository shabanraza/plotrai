import { ArrowUpRight, ReceiptIndianRupee } from 'lucide-react'
import { Button } from '#/components/ui/button'
import { track } from '#/lib/track'

/** HisaabKro is our own GST billing product; UTM tags let its analytics credit plotrai. */
export function hisaabkroUrl(tool: string) {
  const params = new URLSearchParams({
    utm_source: 'plotrai',
    utm_medium: 'referral',
    utm_campaign: 'quote_tools',
    utm_content: tool,
  })
  return `https://hisaabkro.in/?${params.toString()}`
}

/**
 * Promotes HisaabKro (free GST billing, from the same makers) after a quotation is made: the
 * person who just quoted a job will need to invoice it. Labelled as our own product.
 */
export function HisaabkroCta({ tool }: { tool: string }) {
  return (
    <div className="flex flex-col gap-4 rounded-xl bg-[var(--muted)] p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-[var(--background)] text-[var(--foreground)]">
          <ReceiptIndianRupee className="size-4" />
        </span>
        <div className="flex flex-col gap-1">
          <p className="text-base font-semibold text-[var(--foreground)]">
            Got the job? Send a GST invoice
          </p>
          <p className="text-sm text-[var(--foreground)]/75">
            Make GST invoices, keep a khata ledger and track stock with HisaabKro, free billing
            software for small businesses.
          </p>
          <p className="text-xs text-[var(--muted-foreground)]">From the makers of Plotr Ai.</p>
        </div>
      </div>
      <Button asChild size="lg" variant="outline" className="shrink-0">
        <a
          href={hisaabkroUrl(tool)}
          target="_blank"
          rel="noopener"
          onClick={() => track('hisaabkro_cta_click', { tool })}
        >
          Try HisaabKro free
          <ArrowUpRight data-icon="inline-end" />
        </a>
      </Button>
    </div>
  )
}
