import type { H3Event } from 'h3'
import type { ShopProduct } from '#shared/types'
import { listProducts } from './catalogService'

/** Parsed fields extracted from a product's free-text description. */
export interface ParsedOe {
  category: string
  partNumber: string
  oeNumbers: string[]
  applications: string
  specs: string
}

export interface OeMatch {
  product: ShopProduct
  parsed: ParsedOe
}

/**
 * Product descriptions follow one fixed template:
 *   Product category: X. Part number: Y. OE reference numbers: A/B/C.
 *   Vehicle applications: ... Technical specifications: ...
 * We parse it defensively so a missing section never throws.
 */
export function parseProductOe(product: ShopProduct): ParsedOe {
  const d = product.description || ''
  const category = d.match(/Product category:\s*([^.]+)\./i)?.[1]?.trim() || product.productType || 'Automotive component'
  const partNumber = d.match(/Part number:\s*([^.]+)\./i)?.[1]?.trim() || ''
  const oeRaw = d.match(/OE reference numbers:\s*([^.]+)\./i)?.[1]?.trim() || ''
  const oeNumbers = oeRaw
    ? oeRaw.split('/').map((s) => s.trim()).filter(Boolean)
    : product.tags.filter((t) => t && t !== partNumber)
  const applications = d.match(/Vehicle applications:\s*(.*?)\.\s*(?:Technical specifications:|$)/is)?.[1]?.trim() || ''
  const specs = d.match(/Technical specifications:\s*(.*)$/is)?.[1]?.trim() || ''
  return { category, partNumber, oeNumbers, applications, specs }
}

/** OE references are case-insensitive on lookup (e.g. 22390-6a510 == 22390-6A510). */
export function normOe(value: string): string {
  return String(value || '').trim().replace(/\s+/g, '').toUpperCase()
}

/**
 * Build a lookup from every OE reference to the product(s) that carry it.
 *
 * Parsing all 50 products and ~291 references on every request was the single
 * largest CPU cost of an OE page SSR (Cloudflare Workers Free allows only
 * 10 ms CPU per request, and a cold-cache OE page was hitting error 1102).
 * Cache the parsed index inside the isolate for a short TTL and de-duplicate
 * concurrent rebuilds. Product data changes are rare; 5 minutes keeps the
 * index fresh enough while removing the repeated parsing cost.
 */
const INDEX_TTL_MS = 5 * 60 * 1000
let cachedIndex: Map<string, OeMatch[]> | null = null
let cachedAt = 0
let pendingIndex: Promise<Map<string, OeMatch[]>> | null = null

export async function buildOeIndex(event: H3Event): Promise<Map<string, OeMatch[]>> {
  const now = Date.now()
  if (cachedIndex && now - cachedAt < INDEX_TTL_MS) return cachedIndex
  if (pendingIndex) return pendingIndex

  pendingIndex = (async () => {
    const { products } = await listProducts(event)
    const index = new Map<string, OeMatch[]>()
    for (const product of products) {
      const parsed = parseProductOe(product)
      for (const oe of parsed.oeNumbers) {
        const key = normOe(oe)
        if (!key) continue
        const bucket = index.get(key) ?? []
        if (!bucket.some((m) => m.product.handle === product.handle)) {
          bucket.push({ product, parsed })
        }
        index.set(key, bucket)
      }
    }
    cachedIndex = index
    cachedAt = Date.now()
    return index
  })()

  try {
    return await pendingIndex
  } finally {
    pendingIndex = null
  }
}
