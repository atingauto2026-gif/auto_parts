<script setup lang="ts">
type OeProduct = {
  handle: string
  title: string
  productType: string
  image: string | null
  partNumber: string
  category: string
  applications: string
  specs: string
}
type OeResult = {
  oe: string
  products: OeProduct[]
  crossReferences: string[]
}
interface OeGroup { category: string; entries: Array<{ oe: string; partNumber: string; handle: string }> }

definePageMeta({ key: (route) => route.fullPath })

const route = useRoute()
const config = useRuntimeConfig()
const { lp, t, locale } = useI18n()

const { data: oeData } = await useFetch<OeResult>(
  () => `/api/oe/${encodeURIComponent(String(route.params.number ?? ''))}`,
  { key: `oe-detail-${String(route.params.number ?? '')}` },
)

// Full grouped index: used to link this OE page to other references in the
// SAME category. Previously an OE page only linked to its own product's
// cross-references, leaving ~50 isolated clusters with no path between them.
const { data: oeIndexData } = await useFetch<{ groups: OeGroup[]; total: number }>(
  '/api/oe-index',
  { key: 'oe-index-related' },
)

if (!oeData.value) {
  throw createError({ statusCode: 404, statusMessage: 'OE reference not found', fatal: true })
}

const oe = computed(() => oeData.value!.oe)
const products = computed(() => oeData.value!.products)
const primary = computed(() => products.value[0] ?? null)
const crossReferences = computed(() => oeData.value!.crossReferences)

const applicationList = computed(() =>
  (primary.value?.applications ?? '')
    .split(/;\s*/)
    .map((s) => s.trim())
    .filter(Boolean),
)

const specList = computed(() =>
  (primary.value?.specs ?? '')
    .split(/;\s*/)
    .map((s) => s.trim())
    .filter(Boolean),
)

const relatedOes = computed<string[]>(() => {
  const category = primary.value?.category || primary.value?.productType || ''
  if (!category) return []
  const group = (oeIndexData.value?.groups ?? []).find((g) => g.category === category)
  if (!group) return []
  const norm = (v: string) => String(v || '').trim().replace(/\s+/g, '').toUpperCase()
  const own = new Set(crossReferences.value.map(norm))
  return group.entries
    .map((e) => e.oe)
    .filter((oe) => !own.has(norm(oe)))
    .slice(0, 12)
})

const relatedCat = computed(() => {
  const label = t(primary.value?.category || primary.value?.productType || 'automotive component')
  return locale.value === 'en' ? label.toLowerCase() : label
})

// Data-driven summary: each OE page gets a distinct intro built from its own
// category, model count, cross-reference count and part number. This reduces
// template similarity without inventing facts or translating OE data.
const oeSummary = computed(() => {
  const nameLabel = t(primary.value?.category || primary.value?.productType || 'automotive component')
  const name = locale.value === 'en' ? nameLabel.toLowerCase() : nameLabel
  const models = applicationList.value.length
  const refs = crossReferences.value.length
  const part = primary.value?.partNumber
  const lead = [
    t('This page covers OE {oe} — a {name} supplied by VAKTRA', { oe: oe.value, name }),
    part ? t('under part number {part}', { part }) : '',
  ].filter(Boolean).join(' ')
  const tail = [
    models
      ? (models === 1
          ? t('with fitment data for {n} vehicle application', { n: models })
          : t('with fitment data for {n} vehicle applications', { n: models }))
      : '',
    refs > 1 ? t('and {n} interchangeable OE references', { n: refs }) : '',
  ].filter(Boolean).join(' ')
  return `${lead}${tail ? `, ${tail}` : ''}. ${t('All references are cross-checked by our team — confirm the number on your original part before ordering.')}`
})

/* --------------------------------------------------------------------- seo */

const absoluteHero = computed(() => {
  const img = primary.value?.image ?? ''
  if (!img) return `${config.public.siteUrl}/og/og-cover.jpg`
  return img.startsWith('http') ? img : `${config.public.siteUrl}${img}`
})

const pageTitle = computed(() => {
  const name = t(primary.value?.category || primary.value?.productType || 'Automotive part')
  return t('{oe} {name} — cross-reference & fitment', { oe: oe.value, name })
})

const metaDescription = computed(() => {
  const nameLabel = t(primary.value?.category || 'automotive component')
  const name = locale.value === 'en' ? nameLabel.toLowerCase() : nameLabel
  const apps = primary.value?.applications?.split(/;\s*/)[0]?.trim()
  const appsPart = apps ? t(' for {apps}', { apps }) : ''
  const base = t('OE {oe} cross-reference. VAKTRA supplies a {name} that replaces {oe}{appsPart}. Wholesale pricing, MOQ and samples on request.', { oe: oe.value, name, appsPart })
  return base.length > 158 ? `${base.slice(0, 155).trimEnd()}…` : base
})

useSeoMeta({
  title: () => pageTitle.value,
  description: () => metaDescription.value,
  ogTitle: () => `${pageTitle.value} | VAKTRA`,
  ogDescription: () => metaDescription.value,
  ogType: 'website',
  ogImage: () => absoluteHero.value,
  twitterCard: 'summary_large_image',
  twitterTitle: () => `${pageTitle.value} | VAKTRA`,
  twitterDescription: () => metaDescription.value,
  twitterImage: () => absoluteHero.value,
})

const productLd = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'Product',
  name: `${primary.value?.partNumber || oe.value} ${primary.value?.category || ''}`.trim(),
  description: metaDescription.value,
  image: [absoluteHero.value],
  sku: primary.value?.partNumber || oe.value,
  mpn: oe.value,
  category: primary.value?.category || primary.value?.productType,
  brand: { '@type': 'Brand', name: 'VAKTRA' },
  offers: {
    '@type': 'Offer',
    url: `${config.public.siteUrl}/oe/${encodeURIComponent(oe.value)}`,
    seller: { '@type': 'Organization', name: 'VAKTRA' },
    description: t('Wholesale price, MOQ, lead time and availability confirmed on quotation.'),
  },
}))

// One source of truth: these Q&As are rendered as visible text AND emitted as
// FAQPage structured data, so the rendered page and the schema always agree.
const faqList = computed(() => [
  {
    q: t('What does OE {oe} fit?', { oe: oe.value }),
    a: applicationList.value.length
      ? t("OE {oe} is referenced for {apps}. Confirm fitment against your vehicle's OE number before ordering.", { oe: oe.value, apps: applicationList.value.join('; ') })
      : t('OE {oe} is a cross-referenced automotive component. Send us your vehicle details and we will confirm fitment.', { oe: oe.value }),
  },
  {
    q: t('What does OE {oe} cross-reference to?', { oe: oe.value }),
    a: crossReferences.value.length > 1
      ? t('OE {oe} is interchangeable with {refs}. The VAKTRA part number is {part}.', { oe: oe.value, refs: crossReferences.value.slice(1).join(', '), part: primary.value?.partNumber || t('available on request') })
      : t('Contact us with OE {oe} and we will confirm the exact interchangeable references and VAKTRA part number.', { oe: oe.value }),
  },
  {
    q: t('Can I buy OE {oe} wholesale?', { oe: oe.value }),
    a: t('Yes. VAKTRA supplies OE {oe} replacements to distributors, importers and workshop chains. Use the quote links on this page to request pricing, MOQ, lead time and samples.', { oe: oe.value }),
  },
  {
    q: t('How do I confirm that OE {oe} is right for my vehicle?', { oe: oe.value }),
    a: t('Read the number stamped on your existing part and compare it with {oe} above, check the interchangeable references in the table, then send us the number plus your vehicle make, model and year. Our team confirms compatibility before you order.', { oe: oe.value }),
  },
])

const faqLd = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faqList.value.map((item) => ({
    '@type': 'Question',
    name: item.q,
    acceptedAnswer: { '@type': 'Answer', text: item.a },
  })),
}))

const breadcrumbLd = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: t('Home'), item: `${config.public.siteUrl}/` },
    { '@type': 'ListItem', position: 2, name: t('Products'), item: `${config.public.siteUrl}/products` },
    { '@type': 'ListItem', position: 3, name: t('OE cross-reference'), item: `${config.public.siteUrl}/oe` },
    {
      '@type': 'ListItem',
      position: 4,
      name: `OE ${oe.value}`,
      item: `${config.public.siteUrl}/oe/${encodeURIComponent(oe.value)}`,
    },
  ],
}))

useHead({
  script: [
    { type: 'application/ld+json', innerHTML: () => JSON.stringify(productLd.value) },
    { type: 'application/ld+json', innerHTML: () => JSON.stringify(faqLd.value) },
    { type: 'application/ld+json', innerHTML: () => JSON.stringify(breadcrumbLd.value) },
  ],
})

/* ----------------------------------------------------------------- actions */

const quoteHref = computed(() =>
  primary.value
    ? lp(`/products/${primary.value.handle}#quote`)
    : lp(`/contact?oe=${encodeURIComponent(oe.value)}`),
)

const whatsappHref = computed(() => {
  const part = primary.value?.partNumber ? ` (VAKTRA ${primary.value.partNumber})` : ''
  const message = t('Hello VAKTRA — I need a quote for OE {oe}{part}. Please send pricing, MOQ and lead time.', { oe: oe.value, part })
  return `https://wa.me/${config.public.whatsapp}?text=${encodeURIComponent(message)}`
})

function trackQuote() {
  trackEvent('generate_lead', { form: 'oe_page', oe: oe.value })
}
</script>

<template>
  <div class="oe">
    <nav class="oe-crumbs v-container" aria-label="Breadcrumb">
      <NuxtLink :to="lp('/')">{{ t('Home') }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="lp('/products')">{{ t('Products') }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="lp('/oe')">{{ t('OE cross-reference') }}</NuxtLink>
      <span>/</span>
      <span aria-current="page">OE {{ oe }}</span>
    </nav>

    <section class="pg-hero">
      <div class="v-container">
        <span class="v-eyebrow">{{ t('OE cross-reference') }}</span>
        <h1>OE {{ oe }}</h1>
        <p v-if="primary">
          {{ t(primary.category || primary.productType || '') }}{{ primary.partNumber ? ` · VAKTRA ${primary.partNumber}` : '' }}.
          {{ t('Confirm fitment below, or send us your vehicle details for a same-day check.') }}
        </p>
        <div class="oe-hero__actions">
          <a :href="quoteHref" class="oe-btn" @click="trackQuote">{{ t('Request a quote') }}</a>
          <a
            v-if="config.public.whatsapp"
            :href="whatsappHref"
            class="oe-btn oe-btn--ghost"
            target="_blank"
            rel="noopener"
          >{{ t('WhatsApp us') }}</a>
        </div>
      </div>
    </section>

    <section class="v-section">
      <div class="v-container oe-layout">
        <div class="oe-main">
          <div class="oe-quick-answer">
            <span class="oe-quick-answer__label">{{ t('Quick answer') }}</span>
            <p>{{ oeSummary }}</p>
          </div>

          <div v-if="primary" class="oe-product">
            <img
              v-if="primary.image"
              class="oe-product__img"
              :src="primary.image"
              :alt="`${primary.partNumber || oe} ${primary.category}`"
              loading="lazy"
            >
            <div class="oe-product__body">
              <span class="oe-label">{{ t('VAKTRA equivalent') }}</span>
              <h2>{{ primary.partNumber || primary.title }}</h2>
              <p>{{ primary.title }}</p>
              <NuxtLink :to="lp(`/products/${primary.handle}`)" class="oe-link">
                {{ t('View full product page →') }}
              </NuxtLink>
            </div>
          </div>

          <div v-if="applicationList.length" class="oe-block">
            <h2>{{ t('Vehicle applications') }}</h2>
            <p class="oe-note">{{ t("Fitment for OE {oe}. Always confirm against your vehicle's original number before ordering.", { oe }) }}</p>
            <ul class="oe-apps">
              <li v-for="item in applicationList" :key="item">{{ item }}</li>
            </ul>
          </div>

          <div class="oe-block">
            <h2>{{ t('Cross-reference') }}</h2>
            <p class="oe-note">{{ t('OE {oe} is interchangeable with the references below. All are supplied under the same VAKTRA part.', { oe }) }}</p>
            <table class="oe-table">
              <thead>
                <tr><th>{{ t('Reference number') }}</th><th>{{ t('Type') }}</th></tr>
              </thead>
              <tbody>
                <tr v-for="(ref, index) in crossReferences" :key="ref">
                  <td><NuxtLink :to="lp(`/oe/${encodeURIComponent(ref)}`)">{{ ref }}</NuxtLink></td>
                  <td>{{ index === 0 ? t('Requested OE') : t('Interchangeable OE') }}</td>
                </tr>
              </tbody>
            </table>
          </div>

          <div v-if="specList.length" class="oe-block">
            <h2>{{ t('Technical specifications') }}</h2>
            <ul class="oe-specs">
              <li v-for="item in specList" :key="item">{{ item }}</li>
            </ul>
          </div>

          <div v-if="products.length > 1" class="oe-block">
            <h2>{{ t('Also supplies OE {oe}', { oe }) }}</h2>
            <ul class="oe-others">
              <li v-for="p in products.slice(1)" :key="p.handle">
                <NuxtLink :to="lp(`/products/${p.handle}`)">{{ p.partNumber || p.title }} — {{ p.category }}</NuxtLink>
              </li>
            </ul>
          </div>

          <div class="oe-block oe-how">
            <h2>{{ t('How to confirm fitment for OE {oe}', { oe }) }}</h2>
            <ol class="oe-steps">
              <li>{{ t('Read the original number stamped on your existing part and compare it with {oe} above.', { oe }) }}</li>
              <li>{{ t('Check the interchangeable references in the cross-reference table — suppliers often use different codes for the same component.') }}</li>
              <li>{{ t('Send us the number plus your vehicle make, model and year; our team confirms compatibility before you order.') }}</li>
            </ol>
          </div>

          <div v-if="relatedOes.length" class="oe-block oe-related">
            <h2>{{ t('More OE references for this category') }}</h2>
            <p class="oe-note">{{ t('Other {cat} references in the VAKTRA catalogue.', { cat: relatedCat }) }}</p>
            <ul class="oe-related__list">
              <li v-for="ref in relatedOes" :key="ref">
                <NuxtLink :to="lp(`/oe/${encodeURIComponent(ref)}`)">{{ ref }}</NuxtLink>
              </li>
            </ul>
            <p class="oe-related__hub">
              <NuxtLink :to="lp('/oe')">{{ t('Browse by OE number') }} →</NuxtLink>
            </p>
          </div>

          <div class="oe-block oe-faq">
            <h2>{{ t('Frequently asked questions') }}</h2>
            <details v-for="item in faqList" :key="item.q" class="oe-faq__item">
              <summary>{{ item.q }}</summary>
              <p class="oe-faq__answer">{{ item.a }}</p>
            </details>
          </div>
        </div>

        <aside class="oe-aside">
          <div class="oe-quote">
            <h3>{{ t('Get a quote for OE {oe}', { oe }) }}</h3>
            <p>{{ t('Wholesale pricing, MOQ, lead time and samples — send your target volume and we reply with a written quotation.') }}</p>
            <a :href="quoteHref" class="oe-btn" @click="trackQuote">{{ t('Request a quote') }}</a>
            <a
              v-if="config.public.whatsapp"
              :href="whatsappHref"
              class="oe-btn oe-btn--ghost"
              target="_blank"
              rel="noopener"
            >{{ t('Chat on WhatsApp') }}</a>
            <p v-if="config.public.email" class="oe-quote__mail">
              {{ t('Or email') }} <a :href="`mailto:${config.public.email}?subject=Quote%20for%20OE%20${encodeURIComponent(oe)}`">{{ config.public.email }}</a>
            </p>
          </div>
        </aside>
      </div>
    </section>
  </div>
</template>

<style scoped>
.oe-crumbs { display: flex; flex-wrap: wrap; gap: 8px; padding-block: 16px; font-size: 12px; color: var(--v-ink-faint); }
.oe-crumbs a { color: var(--v-ink-soft); }
.oe-crumbs a:hover { color: var(--v-accent); }
.oe-hero__actions { display: flex; flex-wrap: wrap; gap: 12px; margin-top: 24px; }
.oe-btn {
  display: inline-flex; align-items: center; justify-content: center; gap: 8px;
  padding: 13px 22px; border: 1px solid var(--v-accent); border-radius: 4px;
  background: var(--v-accent); color: #fff; font-size: 13px; font-weight: 600;
  cursor: pointer; transition: background .2s, transform .2s, color .2s;
}
.oe-btn:hover { transform: translateY(-1px); background: var(--v-orange); color: #fff; }
.oe-btn--ghost { background: transparent; color: var(--v-ink); border-color: var(--v-line-strong); }
.oe-btn--ghost:hover { background: var(--v-ink); color: #fff; }
.oe-layout { display: grid; grid-template-columns: minmax(0, 1fr) 340px; gap: 48px; align-items: start; }
.oe-product { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 24px; align-items: center; padding: 22px; border: 1px solid var(--v-line); border-radius: var(--v-radius-lg); background: var(--v-surface); }
.oe-product__img { width: 100%; aspect-ratio: 1; object-fit: contain; background: #fff; border-radius: var(--v-radius); }
.oe-product__body h2 { margin: 6px 0 4px; font-size: clamp(1.4rem, 2.4vw, 1.9rem); letter-spacing: -0.02em; }
.oe-product__body p { margin: 0 0 10px; color: var(--v-ink-soft); font-size: 0.95rem; }
.oe-label { font-size: 11px; font-weight: 700; letter-spacing: 0.12em; text-transform: uppercase; color: var(--v-accent); }
.oe-link { font-size: 13px; font-weight: 600; color: var(--v-accent); }
.oe-summary { padding: 18px 22px; margin-bottom: 26px; border-left: 3px solid var(--v-accent); background: var(--v-surface); border-radius: 0 var(--v-radius) var(--v-radius) 0; font-size: 0.98rem; line-height: 1.7; color: var(--v-ink-soft); }
.oe-quick-answer { padding: 16px 22px; margin-bottom: 26px; border: 1px solid var(--v-accent); border-radius: var(--v-radius-lg); background: var(--v-surface); }
.oe-quick-answer__label { display: inline-block; margin-bottom: 8px; font-size: 11px; font-weight: 700; letter-spacing: 0.14em; text-transform: uppercase; color: var(--v-accent); }
.oe-quick-answer p { margin: 0; font-size: 0.98rem; line-height: 1.7; color: var(--v-ink); }
.oe-faq__item { padding: 14px 0; border-bottom: 1px solid var(--v-line); }
.oe-faq__item summary { font-size: 1rem; font-weight: 600; cursor: pointer; list-style: none; display: flex; align-items: center; justify-content: space-between; gap: 16px; }
.oe-faq__item summary::-webkit-details-marker { display: none; }
.oe-faq__item summary::after { content: "+"; flex: none; color: var(--v-accent); font-size: 20px; font-weight: 300; }
.oe-faq__item[open] summary::after { transform: rotate(45deg); }
.oe-faq__answer { margin: 12px 0 0; font-size: 0.94rem; line-height: 1.7; color: var(--v-ink-soft); }
.oe-block { margin-top: 40px; }
.oe-block h2 { font-size: clamp(1.3rem, 2.4vw, 1.8rem); letter-spacing: -0.02em; }
.oe-steps { margin: 14px 0 0; padding-left: 22px; display: grid; gap: 10px; }
.oe-steps li { padding-left: 4px; font-size: 0.95rem; line-height: 1.65; color: var(--v-ink); }
.oe-steps li::marker { color: var(--v-accent); font-weight: 700; }
.oe-note { margin: 8px 0 14px; color: var(--v-ink-faint); font-size: 0.9rem; }
.oe-apps { display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 8px 20px; margin: 0; padding: 0; list-style: none; }
.oe-apps li { padding-left: 18px; position: relative; font-size: 0.95rem; color: var(--v-ink); }
.oe-apps li::before { content: ""; position: absolute; left: 0; top: 0.62em; width: 6px; height: 6px; border-radius: 50%; background: var(--v-accent); }
.oe-table { width: 100%; border-collapse: collapse; font-size: 0.92rem; }
.oe-table th, .oe-table td { padding: 10px 12px; border-bottom: 1px solid var(--v-line); text-align: left; }
.oe-table th { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--v-ink-faint); font-weight: 600; }
.oe-table td:first-child { font-family: var(--v-font-mono, monospace); font-weight: 600; }
.oe-table td a { color: var(--v-accent); }
.oe-specs { margin: 0; padding: 0; list-style: none; display: grid; gap: 8px; }
.oe-specs li { padding: 10px 14px; border: 1px solid var(--v-line); border-radius: var(--v-radius); background: var(--v-surface); font-size: 0.92rem; }
.oe-others { margin: 0; padding-left: 18px; }
.oe-related__list { display: grid; grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); gap: 8px 18px; margin: 0; padding: 0; list-style: none; }
.oe-related__list li { padding: 9px 12px; border: 1px solid var(--v-line); border-radius: var(--v-radius); background: var(--v-surface); font-family: var(--v-font-mono, monospace); font-size: 0.88rem; font-weight: 600; }
.oe-related__list a { color: var(--v-accent); }
.oe-related__list a:hover { text-decoration: underline; }
.oe-related__hub { margin: 16px 0 0; font-size: 0.9rem; }
.oe-related__hub a { color: var(--v-accent); font-weight: 600; }
.oe-aside { position: sticky; top: calc(var(--v-nav-h, 64px) + 24px); }
.oe-quote { padding: 24px; border: 1px solid var(--v-line); border-radius: var(--v-radius-lg); background: var(--v-surface-2); }
.oe-quote h3 { font-size: 1.25rem; letter-spacing: -0.02em; }
.oe-quote p { margin: 10px 0 16px; color: var(--v-ink-soft); font-size: 0.9rem; }
.oe-quote .oe-btn { width: 100%; margin-bottom: 10px; }
.oe-quote__mail { font-size: 0.82rem; color: var(--v-ink-faint); margin: 4px 0 0; }
.oe-quote__mail a { color: var(--v-accent); }
@media (max-width: 960px) {
  .oe-layout { grid-template-columns: 1fr; gap: 32px; }
  .oe-aside { position: static; }
  .oe-product { grid-template-columns: 180px minmax(0, 1fr); }
}
@media (max-width: 560px) {
  .oe-product { grid-template-columns: 1fr; }
  .oe-product__img { max-width: 220px; }
}
</style>
