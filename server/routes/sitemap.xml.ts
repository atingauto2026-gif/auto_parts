import { db } from '../utils/supabase'

// Sitemap covers all indexable pages: static pages + legal docs + published products.
// Product handles are read live from Supabase so new imports appear automatically.
const STATIC_PATHS = [
  '/',
  '/products',
  '/about',
  '/contact',
  '/support',
  '/trade-terms',
  '/legal/privacy',
  '/legal/terms',
  '/legal/imprint',
]

interface HandleRow { handle: string }

export default defineEventHandler(async (event) => {
  const config = useRuntimeConfig(event) as { public?: Record<string, unknown> }
  const base = String(config.public?.siteUrl ?? 'https://vaktraparts.com').replace(/\/$/, '')

  let productPaths: string[] = []
  try {
    const rows = await db<HandleRow[]>(event, 'products', {
      query: { select: 'handle', is_published: 'eq.true', order: 'handle.asc' },
    })
    productPaths = rows.map((r) => `/products/${r.handle}`)
  }
  catch {
    // Database unreachable — still emit static pages rather than an error page.
  }

  const paths = [...STATIC_PATHS, ...productPaths]
  const urls = paths
    .map(p => `  <url><loc>${base}${p === '/' ? '/' : p}</loc></url>`)
    .join('\n')

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  setHeader(event, 'cache-control', 'public, max-age=3600')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
})
