import { db } from '../utils/supabase'
import { buildOeIndex } from '../utils/oe'

// Sitemap covers all indexable pages: static pages + legal docs + published
// products + every OE cross-reference landing page.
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

  // One URL per distinct OE reference (deduplicated, case-insensitive). These
  // are the long-tail pages buyers search with a part number in hand.
  let oePaths: string[] = []
  try {
    const index = await buildOeIndex(event)
    oePaths = Array.from(index.keys())
      .map((oe) => `/oe/${encodeURIComponent(oe)}`)
  }
  catch {
    // OE index unreachable — sitemap still valid without it.
  }

  const paths = [...STATIC_PATHS, ...productPaths, ...oePaths]
  const escapeXml = (value: string) => value.replace(/[<>&"']/g, (char) => ({
    '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&apos;',
  })[char]!)
  const urls = paths
    .map(p => `  <url><loc>${escapeXml(base + (p === '/' ? '/' : p))}</loc></url>`)
    .join('\n')

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  setHeader(event, 'cache-control', 'public, max-age=3600')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>
`
})
