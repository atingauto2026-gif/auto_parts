import type { LandingContent } from '#shared/types'

/**
 * Data corrections applied when products are read from Supabase.
 *
 * Why here and not in the database: the catalogue rows are maintained through
 * the admin import, and a bulk import in December 2026 prefixed the previous
 * brand onto the next brand group of `landing_content.applications`
 * ("Audi Seat Ibiza I", "Ford Daewoo Evanda", "JCB Massey Ferguson 3000", …).
 * The same bug also truncated the HDWK0009 fitment list. Correcting on read
 * fixes every surface (product page, OE pages, search index) without touching
 * the stored rows — the stored rows can be updated later with the same values.
 */

/** [wrong prefix, correct brand] — applied to application titles and descriptions. */
const BRAND_PREFIX_FIXES: Array<[string, string]> = [
  ['Audi Seat', 'Seat'],
  ['Audi Skoda', 'Skoda'],
  ['Audi LADA', 'LADA'],
  ['Audi Zastava', 'Zastava'],
  ['Audi Dacia', 'Dacia'],
  ['Audi Porsche', 'Porsche'],
  ['Ford Citroen', 'Citroen'],
  ['Ford Daewoo', 'Daewoo'],
  ['Honda Acura', 'Acura'],
  ['JCB Case IH', 'Case IH'],
  ['JCB Massey Ferguson', 'Massey Ferguson'],
  ['Kia Genesis', 'Genesis'],
  ['Lexus Scion', 'Scion'],
  ['Nissan Dacia', 'Dacia'],
  ['Nissan Infiniti', 'Infiniti'],
  ['Suzuki Mercedes-Benz', 'Mercedes-Benz'],
]

export function fixApplicationText(text: string): string {
  if (!text) return text
  let out = text
  for (const [wrong, right] of BRAND_PREFIX_FIXES) {
    if (out.includes(wrong)) out = out.split(wrong).join(right)
  }
  return out
}

/**
 * Parts whose fitment list was rebuilt from the factory's original source list
 * (Chinese master list per OE group) instead of the buggy import.
 * HDWK0009 — thermostatic switch, OE 0004235533 / 28286103 / TS6994 …
 */
const APPLICATION_OVERRIDES: Record<string, Array<{ title: string; desc: string }>> = {
  HDWK0009: [
    { title: 'Fiat 124', desc: 'Fiat 124/127/128/131/132/Ducato/Fiorino/Punto/Ritmo/Strada/X1/9/Palio/Superbravo' },
    { title: 'Lancia Y', desc: 'Lancia Y/Beta/Gamma/Thema/Dedra (early models)' },
    { title: 'Alfa Romeo 33', desc: 'Alfa Romeo 33/Alfasud/Alfetta/Giardinetta/164/168' },
    { title: 'Volkswagen Golf I', desc: 'VW Golf I/Rabbit/Passat B1 (Dasher)/Scirocco/Polo/Derby/LT 28-35/40-55 I' },
    { title: 'Audi 80 B1', desc: 'Audi 80 B1 (Fox)/100 C1/C2/500/5000' },
    { title: 'Seat Ibiza I', desc: 'Seat Ibiza I/Marbella/Ronda/Malaga/Toledo I' },
    { title: 'Skoda Favorit', desc: 'Skoda Favorit/Forman/Felicia I/Rapid/105/120/130' },
    { title: 'LADA 2101-2107', desc: 'LADA/VAZ 2101-2107/2108/2109/21099/Niva 2121/2131/Samara/Zhiguli/Riva/Nova' },
    { title: 'Zastava Yugo', desc: 'Zastava Yugo/Yugo Florida' },
    { title: 'Dacia 1325', desc: 'Dacia 1325 (older models)' },
  ],
}

/**
 * Corrected "Vehicle applications:" text for the free-text description that
 * feeds /oe/[number] and /api/oe-index. Same wording as the override above.
 */
const VEHICLE_APPLICATIONS_OVERRIDES: Record<string, string> = {
  HDWK0009: 'Fiat 124/127/128/131/132/Ducato/Fiorino/Punto/Ritmo/Strada/X1/9/Palio/Superbravo; '
    + 'Lancia Y/Beta/Gamma/Thema/Dedra (early models); '
    + 'Alfa Romeo 33/Alfasud/Alfetta/Giardinetta/164/168; '
    + 'VW Golf I/Rabbit/Passat B1 (Dasher)/Scirocco/Polo/Derby/LT 28-35/40-55 I; '
    + 'Audi 80 B1 (Fox)/100 C1/C2/500/5000; '
    + 'Seat Ibiza I/Marbella/Ronda/Malaga/Toledo I; '
    + 'Skoda Favorit/Forman/Felicia I/Rapid/105/120/130; '
    + 'LADA/VAZ 2101-2107/2108/2109/21099/Niva 2121/2131/Samara/Zhiguli/Riva/Nova; '
    + 'Zastava Yugo/Yugo Florida; '
    + 'Dacia 1325 (older models)',
}

/** Fix the applications list on a product's landing content. */
export function correctLanding(landing: LandingContent): LandingContent {
  const code = String(landing.code || '').trim().toUpperCase()
  const override = APPLICATION_OVERRIDES[code]
  const applications = override ?? (landing.applications ?? []).map((item) => ({
    ...item,
    title: fixApplicationText(item.title),
    desc: fixApplicationText(item.desc),
  }))
  return { ...landing, applications }
}

/** Fix the "Vehicle applications:" segment of a product's description text. */
export function correctDescription(description: string): string {
  if (!description) return description
  const code = (description.match(/Part number:\s*([^.]+)\./i)?.[1] ?? '').trim().toUpperCase()
  const override = VEHICLE_APPLICATIONS_OVERRIDES[code]
  if (!override) return description
  return description.replace(
    /(Vehicle applications:\s*)(.*?)(\.\s*(?:Technical specifications:|$))/is,
    (_match, head: string, _old: string, tail: string) => `${head}${override}${tail}`,
  )
}
