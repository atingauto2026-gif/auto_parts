import { db } from '../utils/supabase'
import { buildOeIndex } from '../utils/oe'

// Sitemap covers all indexable pages for every language: static pages + legal
// docs + published products + every OE cross-reference landing page.
// English is the default (no prefix); de/fr/it/es get a path prefix.
// Each URL carries xhtml:link hreflang entries pointing at all language versions.
const STATIC_PATHS = [
  '/',
  '/products',
  '/oe',
  '/about',
  '/contact',
  '/support',
  '/trade-terms',
  '/legal/privacy',
  '/legal/terms',
  '/legal/imprint',
]

const LOCALES = ['en', 'de', 'fr', 'it', 'es'] as const
type Locale = (typeof LOCALES)[number]

interface HandleRow { handle: string }

/** Map a locale-neutral path to its absolute localized URL. */
function localizedUrl(base: string, path: string, loc: Locale): string {
  if (loc === 'en') return base + (path === '/' ? '/' : path)
  const p = path === '/' ? `/${loc}` : `/${loc}${path}`
  return base + p
}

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

  // lastmod signals page freshness so crawlers re-visit efficiently.
  // The catalogue table has no per-row timestamp, so product/OE pages use
  // today's UTC date (stable within a day thanks to the 1h sitemap cache);
  // static pages use a fixed deployment date as their last change marker.
  const today = new Date().toISOString().slice(0, 10)
  const staticLastmod = '2026-12-18'
  const lastmodFor = (p: string) =>
    STATIC_PATHS.includes(p) ? staticLastmod : today

  // For each neutral path emit one <url> per locale, each listing all locales
  // as hreflang alternates (reciprocal annotation) + an x-default pointing to English.
  const lines: string[] = []
  for (const p of paths) {
    const lastmod = lastmodFor(p)
    const alternates = LOCALES.map((loc) =>
      `      <xhtml:link rel="alternate" hreflang="${loc}" href="${escapeXml(localizedUrl(base, p, loc))}" />`,
    )
    alternates.push(
      `      <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(localizedUrl(base, p, 'en'))}" />`,
    )
    for (const loc of LOCALES) {
      lines.push(
        `  <url>\n    <loc>${escapeXml(localizedUrl(base, p, loc))}</loc>\n    <lastmod>${lastmod}</lastmod>\n${alternates.join('\n')}\n  </url>`,
      )
    }
  }

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  setHeader(event, 'cache-control', 'public, max-age=3600')
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${lines.join('\n')}
</urlset>
`
})
