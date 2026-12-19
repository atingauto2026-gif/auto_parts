import { buildOeIndex } from '../utils/oe'

/**
 * Grouped OE cross-reference index.
 *
 * Powers two things:
 *  1. The /oe hub page, which lists every OE reference by category.
 *  2. The "same-category" links on individual OE pages, which connect the
 *     previously isolated cross-reference clusters into one crawlable graph.
 *
 * Route name is intentionally /api/oe-index (not /api/oe/index) so it can
 * never collide with the existing /api/oe/:number dynamic endpoint.
 */
export default defineEventHandler(async (event) => {
  const index = await buildOeIndex(event)
  const groups = new Map<string, Array<{ oe: string; partNumber: string; handle: string }>>()

  for (const [oe, matches] of index) {
    const first = matches[0]
    if (!first) continue
    const category = first.parsed.category || first.product.productType || 'Automotive component'
    const bucket = groups.get(category) ?? []
    bucket.push({
      oe,
      partNumber: first.parsed.partNumber || '',
      handle: first.product.handle || '',
    })
    groups.set(category, bucket)
  }

  const grouped = Array.from(groups, ([category, entries]) => ({
    category,
    entries: entries.sort((a, b) => a.oe.localeCompare(b.oe)),
  })).sort((a, b) => a.category.localeCompare(b.category))

  setHeader(event, 'cache-control', 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400')

  return {
    groups: grouped,
    total: grouped.reduce((n, g) => n + g.entries.length, 0),
  }
})
