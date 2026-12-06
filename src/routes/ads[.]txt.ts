import { createFileRoute } from '@tanstack/react-router'
import { ADSENSE_CLIENT, adsTxtBody } from '#/lib/adsense'

/**
 * /ads.txt — authorises Google to sell ad space on plotrai.in. Built from VITE_ADSENSE_CLIENT at
 * build time; 404s when AdSense is not configured. (robots.txt and sitemap.xml are static files in
 * /public, but this one depends on a build variable, so it is a server route.)
 */
export const Route = createFileRoute('/ads.txt')({
  server: {
    handlers: {
      GET: () => {
        const body = adsTxtBody(ADSENSE_CLIENT)
        if (!body) {
          return new Response('Not found\n', {
            status: 404,
            headers: { 'content-type': 'text/plain; charset=utf-8' },
          })
        }
        return new Response(body, {
          status: 200,
          headers: {
            'content-type': 'text/plain; charset=utf-8',
            'cache-control': 'public, max-age=3600, s-maxage=86400',
          },
        })
      },
    },
  },
})
