import type { ShopProduct } from '#shared/types'
import { buildOeIndex, normOe } from '../../utils/oe'

interface OeResult {
  oe: string
  products: {
    handle: string
    title: string
    productType: string
    image: string | null
    partNumber: string
    category: string
    applications: string
    specs: string
  }[]
  crossReferences: string[]
}

export default defineEventHandler(async (event): Promise<OeResult> => {
  const raw = decodeURIComponent(getRouterParam(event, 'number') || '').trim()
  if (!raw) throw createError({ statusCode: 400, statusMessage: 'OE number is required.' })

  const index = await buildOeIndex(event)
  const matches = index.get(normOe(raw)) ?? []

  if (!matches.length) {
    throw createError({ statusCode: 404, statusMessage: 'OE reference not found' })
  }

  // Union of every OE reference carried by the matched product(s); the requested
  // number is listed first so it always anchors the cross-reference table.
  const seen = new Set<string>()
  const crossReferences: string[] = []
  const pushRef = (ref: string) => {
    const key = normOe(ref)
    if (!key || seen.has(key)) return
    seen.add(key)
    crossReferences.push(ref.trim())
  }
  pushRef(raw)
  for (const match of matches) for (const ref of match.parsed.oeNumbers) pushRef(ref)

  const products = matches.map(({ product, parsed }: { product: ShopProduct; parsed: { partNumber: string; category: string; applications: string; specs: string } }) => ({
    handle: product.handle,
    title: product.title,
    productType: product.productType,
    image: product.featuredImage?.url ?? null,
    partNumber: parsed.partNumber || product.title.split(/[—–|-]/)[0]?.trim() || '',
    category: parsed.category,
    applications: parsed.applications,
    specs: parsed.specs,
  }))

  setHeader(event, 'cache-control', 'public, max-age=300, s-maxage=3600')
  return { oe: raw, products, crossReferences }
})
