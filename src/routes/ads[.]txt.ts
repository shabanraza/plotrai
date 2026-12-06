import { createFileRoute } from '@tanstack/react-router'
import { ADSENSE_CLIENT, adsTxtResponse } from '#/lib/adsense'

/**
 * /ads.txt — authorises Google to sell ad space on plotrai.in. Built from VITE_ADSENSE_CLIENT at
 * build time; 404s when AdSense is not configured. (robots.txt and sitemap.xml are static files in
 * /public, but this one depends on a build variable, so it is a server route.)
 */
export const Route = createFileRoute('/ads.txt')({
  server: {
    handlers: {
      GET: () => adsTxtResponse(ADSENSE_CLIENT),
    },
  },
})
