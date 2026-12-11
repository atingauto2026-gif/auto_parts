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

/** Build a lookup from every OE reference to the product(s) that carry it. */
export async function buildOeIndex(event: H3Event): Promise<Map<string, OeMatch[]>> {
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
  return index
}
