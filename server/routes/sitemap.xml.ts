import type { H3Event } from 'h3'
import { db } from '../utils/supabase'
import { buildOeIndex } from '../utils/oe'
import { memo } from '../utils/memo'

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

// Generating 1,755 <url> entries with hreflang alternates on every crawler hit
// took seconds and re-queried Supabase each time. The XML is cached for an
// hour in-process; crawl bursts now cost a string return.
export default defineEventHandler(async (event) => {
  const xml = await memo('sitemap:xml', 60 * 60 * 1000, () => buildSitemap(event))
  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  setHeader(event, 'cache-control', 'public, max-age=3600')
  return xml
})

async function buildSitemap(event: H3Event): Promise<string> {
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

  // lastmod only needs to be truthful, not fresh every day: crawlers learn to
  // ignore a lastmod that changes on every fetch. The catalogue has no per-row
  // timestamp, so one fixed date marks the last content update.
  const CATALOG_LASTMOD = '2026-12-30'
  const lastmodFor = (_p: string) => CATALOG_LASTMOD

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

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${lines.join('\n')}
</urlset>
`
}
