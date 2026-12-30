<script setup lang="ts">
import type { LandingContent, ShopProduct } from '#shared/types'

definePageMeta({
  key: (route) => route.fullPath,
})

const route = useRoute()
const config = useRuntimeConfig()
const { t, lp, locale } = useI18n()

const { data, error } = await useFetch<{
  source: 'supabase'
  product: ShopProduct
  landing: LandingContent
}>(() => `/api/products/${route.params.handle}`, { key: 'product-detail' })

if (error.value || !data.value) {
  throw createError({ statusCode: 404, statusMessage: t('Product not found') })
}

const product = computed(() => data.value!.product)
const landing = computed(() => data.value!.landing)

/* --------------------------------------------------------------- content */

const heroImage = computed(
  () => landing.value.heroImage || product.value.featuredImage?.url || '',
)

const heroStats = computed(() => landing.value.stats.slice(0, 4))
const metrics = computed(() => landing.value.metrics ?? [])
const overview = computed(() => landing.value.overview ?? null)
const engineering = computed(() => landing.value.engineering ?? null)
const performance = computed(() => landing.value.performance ?? null)
const applications = computed(() => landing.value.applications ?? [])
const faq = computed(() => landing.value.faq ?? [])
const notes = computed(() => landing.value.notes ?? [])
const specs = computed(() => landing.value.specs)

// The stored overview heading is "<code> <English name>" (e.g. "HDDCF0001 Solenoid
// Valve"). Swap the name for its translation so the heading matches the page
// language without duplicating 50 per-product entries in the dictionary.
const overviewHeading = computed(() => {
  const heading = overview.value?.heading ?? ''
  const name = landing.value.name
  if (!heading) return ''
  return name && heading.includes(name) ? heading.replace(name, t(name)) : t(heading)
})

/* --------- AI-friendly direct answer (built from real product data) ---------
 * AI answer engines cite text that states the facts up front. This block turns
 * the product record into plain, self-contained sentences: what the part is,
 * which OE numbers it replaces and which vehicles it fits. It is rendered as
 * visible text near the top AND mirrored into the Product/FAQ structured data.
 * Product names, OE numbers and parameters stay verbatim (never translated).
 */
const oeNumbers = computed<string[]>(() => {
  const group = (specs.value ?? []).find(
    (g) => /cross-?reference|OE/i.test(g.title) && (g.items ?? []).some((i) => /OE/i.test(i.label)),
  )
  const fromSpecs = (group?.items ?? [])
    .filter((i) => /OE/i.test(i.label))
    .map((i) => String(i.value ?? '').trim())
    .filter(Boolean)
  if (fromSpecs.length) return fromSpecs
  // Fallback: tags carry OE numbers (product.tags includes part number + OEs).
  // Exclude the part number itself — it is NOT an OE reference and would
  // otherwise become a link to a non-existent /oe/[number] page.
  const ownPart = String(landing.value.code ?? product.value.title ?? '').trim().toUpperCase()
  return (product.value.tags ?? [])
    .filter((tag) => /[0-9]{4,}/.test(tag) && String(tag).trim().toUpperCase() !== ownPart)
    .slice(0, 8)
})

const fitmentList = computed<string[]>(() =>
  applications.value.map((a) => a.title || a.desc).filter(Boolean),
)

const quickAnswer = computed(() => {
  const code = landing.value.code
  const catLabel = t(landing.value.categoryLabel || landing.value.name)
  // English sentences need a lowercase category; translated nouns keep their
  // language-native capitalization (e.g. German "Magnetventil").
  const cat = locale.value === 'en' ? catLabel.toLowerCase() : catLabel
  const oe = oeNumbers.value
  const fit = fitmentList.value
  const bits: string[] = []
  bits.push(t('The {code} is a {cat} supplied by VAKTRA.', { code, cat }))
  if (oe.length) {
    bits.push(oe.length > 1
      ? t('It is listed against OE references {oe}.', { oe: oe.join(', ') })
      : t('It is listed against OE reference {oe}.', { oe: oe.join(', ') }))
  }
  if (fit.length) {
    const more = fit.length > 3
      ? ' ' + (fit.length - 3 > 1
          ? t('and {n} more applications', { n: fit.length - 3 })
          : t('and {n} more application', { n: fit.length - 3 }))
      : ''
    bits.push(t('It is used on {fit}.', { fit: fit.slice(0, 3).join(', ') + more }))
  }
  bits.push(t('Fitment should be confirmed against the number on your original part before ordering.'))
  return bits.join(' ')
})

/* Keep the plain-text quickAnswer for Product schema / FAQ answers, but render
 * the visible copy with every OE number as a real link into /oe/[number].
 * These are the highest-value internal links on the site: the anchor text IS
 * the OE number buyers search for, and they flow from the strongest pages to
 * the long-tail reference pages. */
const quickAnswerParts = computed<Array<{ text: string; href?: string }>>(() => {
  const text = quickAnswer.value
  const oes = oeNumbers.value.filter(Boolean)
  if (!oes.length) return [{ text }]
  const escaped = oes.map((oe) => oe.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'))
  const re = new RegExp(`(${escaped.join('|')})`, 'g')
  return text
    .split(re)
    .filter((chunk) => chunk !== '')
    .map((chunk) => ({
      text: chunk,
      href: oes.includes(chunk) ? lp(`/oe/${encodeURIComponent(chunk)}`) : undefined,
    }))
})

/** The "OE cross-reference" specs group holds one OE number per row. */
function isOeSpecItem(group: { title: string }, item: { label: string }): boolean {
  return /cross-?reference|OE/i.test(group.title) && /OE/i.test(item.label)
}

function oeHref(value: unknown): string {
  return lp(`/oe/${encodeURIComponent(String(value ?? '').trim())}`)
}

const chartMax = computed(() =>
  Math.max(1, ...(performance.value?.points.map((point) => point.value) ?? [1])),
)

// All product photos live in `galleryImages` (an array of URLs). The old
// `gallery` field is empty for every SKU, so render the real ones here.
const galleryImages = computed<string[]>(() => landing.value.galleryImages ?? [])
const envelope = computed(() => landing.value.gallery?.slice(0, 4) ?? [])
const safety = computed(() => landing.value.safety)

/* --------- lightbox (click a gallery image to view it full size) --------- */
const lightboxIndex = ref<number | null>(null)
const lightboxOpen = computed(() => lightboxIndex.value !== null)
function openLightbox(index: number) { lightboxIndex.value = index }
function closeLightbox() { lightboxIndex.value = null }
function stepLightbox(delta: number) {
  if (lightboxIndex.value === null) return
  const n = galleryImages.value.length
  lightboxIndex.value = (lightboxIndex.value + delta + n) % n
}
function onLightboxKey(e: KeyboardEvent) {
  if (lightboxIndex.value === null) return
  if (e.key === 'Escape') closeLightbox()
  else if (e.key === 'ArrowLeft') stepLightbox(-1)
  else if (e.key === 'ArrowRight') stepLightbox(1)
}
onMounted(() => document.addEventListener('keydown', onLightboxKey))
onBeforeUnmount(() => document.removeEventListener('keydown', onLightboxKey))

/* ------------------------------------------------------------- commerce */

const variants = computed(() => product.value.variants)
const variantOptions = computed(() => variants.value.map((item) => ({
  label: `${item.title}${item.availableForSale ? '' : ` — ${t('unavailable')}`}`,
  value: item.id,
  disabled: !item.availableForSale,
})))
const selectedId = ref(variants.value[0]?.id ?? '')
const variant = computed(
  () => variants.value.find((item) => item.id === selectedId.value) ?? variants.value[0] ?? null,
)
const inStock = computed(() => variant.value?.availableForSale ?? product.value.availableForSale)

const whatsappHref = computed(() => {
  const message = `${t("Hello! I'm interested in the")} ${landing.value.code} ${landing.value.name}. ${t('Could you send me pricing, MOQ and lead time?')}`
  return `https://wa.me/${config.public.whatsapp}?text=${encodeURIComponent(message)}`
})

function trackWhatsApp() {
  trackEvent('contact', { method: 'whatsapp', product: landing.value.code })
}

/* ------------------------------------------------------------------ seo */

const absoluteHero = computed(() =>
  heroImage.value.startsWith('http') ? heroImage.value : `${config.public.siteUrl}${heroImage.value}`,
)

// Every product photo as absolute URLs (hero first, de-duplicated) for the
// Product structured data — gives Google more image-search entry points.
const absoluteGallery = computed<string[]>(() => {
  const urls = galleryImages.value.map((src) =>
    src.startsWith('http') ? src : `${config.public.siteUrl}${src}`,
  )
  return Array.from(new Set([absoluteHero.value, ...urls].filter(Boolean)))
})

// Intrinsic size of the white-background product photos (used to prevent CLS).
const IMG_W = 900
const IMG_H = 675

const metaDescription = computed(() => {
  const text = t(landing.value.lead || landing.value.tagline)
  return text.length > 158 ? `${text.slice(0, 155).trimEnd()}…` : text
})

const pageTitle = computed(() => `${landing.value.code} ${t(landing.value.name)}`)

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
  name: pageTitle.value,
  description: quickAnswer.value || metaDescription.value,
  image: absoluteGallery.value,
  sku: landing.value.code,
  category: landing.value.categoryLabel,
  brand: { '@type': 'Brand', name: 'VAKTRA' },
}))

const breadcrumbLd = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${config.public.siteUrl}/` },
    { '@type': 'ListItem', position: 2, name: 'Products', item: `${config.public.siteUrl}/products` },
    {
      '@type': 'ListItem',
      position: 3,
      name: landing.value.categoryLabel,
      item: `${config.public.siteUrl}/products?category=${landing.value.category}`,
    },
    {
      '@type': 'ListItem',
      position: 4,
      name: pageTitle.value,
      item: `${config.public.siteUrl}/products/${product.value.handle}`,
    },
  ],
}))

// Data-driven Q&As first (so AI engines get the exact OE/fitment facts), then
// the general sales FAQs from the catalogue. Both are rendered as visible text.
const dataFaq = computed(() => {
  const code = landing.value.code
  const oe = oeNumbers.value
  const fit = fitmentList.value
  const rows: Array<{ q: string; a: string }> = []
  if (oe.length) {
    rows.push({
      q: t('What OE numbers does the {code} replace?', { code }),
      a: oe.length > 1
        ? t('The {code} is listed against OE references {oe}. Match the number stamped on your original part before ordering; our team can confirm interchangeability.', { code, oe: oe.join(', ') })
        : t('The {code} is listed against OE reference {oe}. Match the number stamped on your original part before ordering; our team can confirm interchangeability.', { code, oe: oe.join(', ') }),
    })
  }
  if (fit.length) {
    rows.push({
      q: t('Which vehicles does the {code} fit?', { code }),
      a: t('The {code} is used on {fit}. Fitment can vary by year, trim and market — send us your vehicle make, model and year for a same-day confirmation.', { code, fit: fit.join(', ') }),
    })
  }
  return rows
})

const allFaq = computed(() => [...dataFaq.value, ...faq.value])

const faqLd = computed(() =>
  allFaq.value.length
    ? {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: allFaq.value.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a },
        })),
      }
    : null,
)

useHead({
  script: [
    { type: 'application/ld+json', innerHTML: () => JSON.stringify(productLd.value) },
    { type: 'application/ld+json', innerHTML: () => JSON.stringify(breadcrumbLd.value) },
    ...(faqLd.value
      ? [{ type: 'application/ld+json', innerHTML: () => JSON.stringify(faqLd.value) }]
      : []),
  ],
})
</script>

<template>
  <div class="dl">
    <!-- 1 · Hero -->
    <section id="top" class="dl-hero dl-anchor">
      <img
        v-if="heroImage"
        class="dl-hero__media"
        :src="heroImage"
        :alt="`${landing.code} ${landing.name}`"
        :width="IMG_W"
        :height="IMG_H"
        fetchpriority="high"
      >
      <div class="dl-hero__shade"></div>

      <div class="dl-inner">
        <div class="dl-hero__copy">
          <p class="dl-hero__eyebrow">{{ t(landing.categoryLabel) }}</p>

          <h1>
            <span class="dl-hero__model">{{ landing.code }}</span> <span>{{ t(landing.name) }}</span>
          </h1>

          <p class="dl-hero__summary">{{ t(landing.lead) }}</p>

          <div v-if="quickAnswer" class="dl-quick-answer">
            <p class="dl-quick-answer__label">{{ t('Quick answer') }}</p>
            <p class="dl-quick-answer__text">
              <template v-for="(part, i) in quickAnswerParts" :key="i">
                <NuxtLink v-if="part.href" :to="part.href" class="dl-quick-answer__oe">{{ part.text }}</NuxtLink>
                <template v-else>{{ part.text }}</template>
              </template>
            </p>
          </div>

          <div class="dl-hero__actions">
            <a class="dl-cta" href="#quote">{{ t('Request a quote') }}</a>
            <a class="dl-ghost" href="#specs">{{ t('View specifications') }}</a>
          </div>
        </div>

        <dl v-if="heroStats.length" class="dl-hero__stats">
          <div v-for="stat in heroStats" :key="stat.label" class="dl-hero__stat">
            <dt>{{ t(stat.label) }}</dt>
            <dd>{{ t(stat.value) }}</dd>
          </div>
        </dl>
      </div>
    </section>

    <!-- 2 · Overview -->
    <section id="overview" class="dl-section dl-section--flush dl-anchor">
      <div class="dl-inner">
        <div v-if="overview" class="dl-split">
          <div class="dl-split__copy" data-reveal>
            <p class="dl-eyebrow">{{ t('Overview') }}</p>
            <h2>{{ overviewHeading }}</h2>
            <p v-for="line in overview.paragraphs" :key="line" class="dl-lede">{{ t(line) }}</p>
          </div>

          <figure v-if="heroImage" class="dl-figure dl-figure--tall" data-reveal>
            <img :src="heroImage" :alt="`${landing.code} ${landing.name}`" loading="lazy">
          </figure>
        </div>

        <dl v-if="metrics.length" class="dl-metrics">
          <div v-for="metric in metrics" :key="metric.label" class="dl-metric" data-reveal>
            <dd>{{ metric.value }}<span v-if="metric.unit">{{ metric.unit }}</span></dd>
            <dt>{{ t(metric.label) }}</dt>
          </div>
        </dl>
      </div>
    </section>

    <!-- 3 · Order -->
    <section id="buy" class="dl-section dl-anchor">
      <div class="dl-inner">
        <div class="dl-buy" data-reveal>
          <div class="dl-buy__main">
            <p class="dl-eyebrow" style="margin-bottom: 0">{{ t('Order') }}</p>

            <div class="dl-buy__price">
              <strong>{{ t('Wholesale pricing on request') }}</strong>
              <span class="dl-stock-tag">{{ t('Availability confirmed by enquiry') }}</span>
            </div>

            <div v-if="variants.length > 1" class="dl-form">
              <label>
                {{ t('Configuration') }}
                <a-select
                  v-model:value="selectedId"
                  :options="variantOptions"
                  class="dl-variant-select"
                />
              </label>
            </div>

            <div class="dl-buy__row">
              <NuxtLink to="#quote" class="dl-cta">{{ t('Request a quote') }}</NuxtLink>
              <span class="dl-buy__availability">{{ inStock ? t('Ask us to confirm stock') : t('Check availability') }}</span>
            </div>
          </div>

          <aside class="dl-buy__aside">
            <h3>{{ t('Check fitment before ordering') }}</h3>
            <p>
              {{ t('Fitment can vary by year, trim and market. Share your vehicle details with our team if you want a second opinion before ordering.') }}
            </p>

            <ul v-if="landing.features.length" class="dl-buy__list">
              <li v-for="feature in landing.features.slice(0, 3)" :key="feature">
                <AppIcon name="check" :size="14" />
                <span>{{ t(feature) }}</span>
              </li>
            </ul>

            <a v-if="config.public.whatsapp" :href="whatsappHref" target="_blank" rel="noopener" class="dl-ghost" style="justify-content: center" @click="trackWhatsApp">
              <AppIcon name="whatsapp" :size="16" />
              {{ t('Chat on WhatsApp') }}
            </a>
            <NuxtLink v-else :to="lp('/contact')" class="dl-ghost" style="justify-content: center">
              {{ t('Ask about fitment') }}
            </NuxtLink>
          </aside>
        </div>
      </div>
    </section>

    <!-- 4 · Engineering -->
    <section v-if="engineering" id="engineering" class="dl-section dl-section--soft dl-anchor">
      <div class="dl-inner">
        <div class="dl-stack">
          <figure v-if="engineering.image" class="dl-stack__figure" data-reveal>
            <img :src="engineering.image" :alt="engineering.heading" loading="lazy">
          </figure>

          <div class="dl-stack__copy" data-reveal>
            <p class="dl-eyebrow">{{ t('Engineering') }}</p>
            <h2>{{ t(engineering.heading) }}</h2>
            <p class="dl-lede">{{ t(engineering.lead) }}</p>

            <ul class="dl-sensor-list">
              <li v-for="item in engineering.items" :key="item.name">
                <p class="dl-sensor-list__head">
                  <span>{{ t(item.name) }}</span>
                  <strong>{{ item.value }}</strong>
                </p>
                <p v-if="item.detail" class="dl-sensor-list__detail">{{ t(item.detail) }}</p>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>

    <!-- 5 · Performance -->
    <section v-if="performance" class="dl-section">
      <div class="dl-inner">
        <div class="dl-section__head" data-reveal>
          <p class="dl-eyebrow">{{ t('Performance') }}</p>
          <h2>{{ t(performance.heading) }}</h2>
          <p class="dl-lede">{{ t(performance.lead) }}</p>
        </div>

        <div class="dl-perf">
          <div class="dl-chart" data-reveal>
            <div class="dl-chart__plot">
              <div v-for="point in performance.points" :key="point.label" class="dl-chart__col">
                <span class="dl-chart__value">{{ t(point.caption) }}</span>
                <span
                  class="dl-chart__bar"
                  :style="{ height: `${Math.round((point.value / chartMax) * 100)}%` }"
                ></span>
                <span class="dl-chart__caption">{{ t(point.label) }}</span>
              </div>
            </div>
            <p class="dl-chart__title">{{ t(performance.chartTitle) }}</p>
            <p class="dl-chart__note">{{ t(performance.note) }}</p>
          </div>

          <figure v-if="performance.figureImage" class="dl-tether" data-reveal>
            <img :src="performance.figureImage" :alt="performance.figureTitle" loading="lazy">
            <figcaption>
              <h3>{{ t(performance.figureTitle) }}</h3>
              <p>{{ t(performance.figureText) }}</p>
            </figcaption>
          </figure>
        </div>
      </div>
    </section>

    <!-- 6 · Product image gallery -->
    <section v-if="galleryImages.length" id="gallery" class="dl-section">
      <div class="dl-inner">
        <div class="dl-section__head" data-reveal>
          <p class="dl-eyebrow">{{ t('Detail') }}</p>
          <h2>{{ t('Product images') }}</h2>
          <p class="dl-lede">
            {{ t('View the component from every angle. Click an image to enlarge.') }}
          </p>
        </div>

        <div class="dl-gallery">
          <button
            v-for="(src, index) in galleryImages"
            :key="src"
            type="button"
            class="dl-gallery__item"
            :aria-label="`${landing.code} — ${t('View larger')}`"
            data-reveal
            @click="openLightbox(index)"
          >
            <img :src="src" :alt="`${landing.code} ${landing.name} — ${index + 1}`" :width="IMG_W" :height="IMG_H" loading="lazy">
            <span class="dl-gallery__zoom"><AppIcon name="plus" :size="16" /></span>
          </button>
        </div>
      </div>
    </section>

    <!-- 6b · Safety systems -->
    <section v-if="safety.length" class="dl-section dl-section--panel">
      <div class="dl-inner">
        <div class="dl-section__head" data-reveal>
          <p class="dl-eyebrow">{{ t('Operating envelope') }}</p>
          <h2>{{ t('Safety and testing') }}</h2>
        </div>

        <div class="dl-apps">
          <article
            v-for="(item, index) in safety"
            :key="item.title"
            class="dl-app"
            data-reveal
          >
            <span class="dl-app__index">0{{ index + 1 }}</span>
            <h3>{{ t(item.title) }}</h3>
            <p>{{ t(item.text) }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- 7 · Applications -->
    <section v-if="applications.length" class="dl-section">
      <div class="dl-inner">
        <div class="dl-section__head" data-reveal>
          <p class="dl-eyebrow">{{ t('Applications') }}</p>
          <h2>{{ t('Vehicle applications') }}</h2>
        </div>

        <div class="dl-apps">
          <article
            v-for="(item, index) in applications"
            :key="item.title"
            class="dl-app"
            data-reveal
          >
            <span class="dl-app__index">0{{ index + 1 }}</span>
            <h3>{{ item.title }}</h3>
            <p>{{ item.desc }}</p>
          </article>
        </div>
      </div>
    </section>

    <!-- 8 · Specifications -->
    <section v-if="specs.length" id="specs" class="dl-section dl-anchor">
      <div class="dl-inner">
        <div class="dl-section__head" data-reveal>
          <p class="dl-eyebrow">{{ t('Specifications') }}</p>
          <h2><span class="dl-accent">{{ landing.code }}</span> {{ t('full specification') }}</h2>
        </div>

        <div class="dl-spec-groups">
          <div v-for="group in specs" :key="group.title" data-reveal>
            <div class="dl-spec-group__title">{{ t(group.title) }}</div>
            <table class="dl-spec-table">
              <tbody>
                <tr v-for="item in group.items" :key="item.label">
                  <th scope="row">{{ t(item.label) }}</th>
                  <td>
                    <NuxtLink v-if="isOeSpecItem(group, item)" :to="oeHref(item.value)" class="dl-spec-oe">{{ item.value }}</NuxtLink>
                    <template v-else>{{ t(item.value) }}</template>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <p class="dl-oe-hub">
          <NuxtLink :to="lp('/oe')">{{ t('Browse by OE number') }} →</NuxtLink>
        </p>
      </div>
    </section>

    <!-- 9 · FAQ -->
    <section v-if="allFaq.length" id="faq" class="dl-section dl-section--panel dl-anchor">
      <div class="dl-inner">
        <div class="dl-section__head" data-reveal>
          <p class="dl-eyebrow">{{ t('Questions') }}</p>
          <h2>{{ t('Frequently asked questions') }}</h2>
        </div>

        <div class="dl-faq">
          <details v-for="item in allFaq" :key="item.q" class="dl-faq__item" data-reveal>
            <summary>{{ t(item.q) }}</summary>
            <div class="dl-faq__answer"><p>{{ t(item.a) }}</p></div>
          </details>
        </div>
      </div>
    </section>

    <!-- 10 · Quote -->
    <section id="quote" class="dl-quote dl-anchor">
      <div class="dl-inner dl-quote__inner">
        <div class="dl-quote__copy" data-reveal>
          <p class="dl-eyebrow">{{ t('Request a quote') }}</p>
          <h2>{{ t('Request a quote for') }} {{ landing.code }}</h2>
          <p class="dl-quote__lead">
            {{ t('Send your quantity and target market. We reply with unit price, MOQ, lead time and packing — usually within one business day.') }}
          </p>

          <ul class="dl-quote__points">
            <li>{{ t('Unit price, MOQ and lead time') }}</li>
            <li>{{ t('Cross-check against your OE list') }}</li>
            <li>{{ t('Packing, labelling and FOB terms') }}</li>
          </ul>

          <p class="dl-quote__lead">
            {{ t('Have a list? Upload your Excel file with OE numbers and quantities and we will quote line by line.') }}
          </p>
        </div>

        <div data-reveal>
          <DedicatedQuoteForm :product="`${landing.code} ${landing.name}`" :code="landing.code" />
        </div>
      </div>
    </section>

    <!-- 11 · Notes -->
    <section v-if="notes.length" class="dl-notes">
      <div class="dl-inner dl-notes__inner">
        <p v-for="line in notes" :key="line">{{ t(line) }}</p>
      </div>
    </section>

    <!-- 12 · Image lightbox -->
    <Teleport to="body">
      <Transition name="dl-lb">
        <div
          v-if="lightboxOpen"
          class="dl-lb"
          role="dialog"
          aria-modal="true"
          :aria-label="t('Product images')"
          @click.self="closeLightbox"
        >
          <button type="button" class="dl-lb__close" :aria-label="t('Close')" @click="closeLightbox">
            <AppIcon name="close" :size="22" />
          </button>
          <button
            v-if="galleryImages.length > 1"
            type="button"
            class="dl-lb__nav dl-lb__nav--prev"
            :aria-label="t('Previous image')"
            @click="stepLightbox(-1)"
          >
            <AppIcon name="chevron-left" :size="26" />
          </button>
          <figure class="dl-lb__figure" @click.self="closeLightbox">
            <img :src="galleryImages[lightboxIndex]" :alt="`${landing.code} ${landing.name}`">
            <figcaption>{{ lightboxIndex! + 1 }} / {{ galleryImages.length }}</figcaption>
          </figure>
          <button
            v-if="galleryImages.length > 1"
            type="button"
            class="dl-lb__nav dl-lb__nav--next"
            :aria-label="t('Next image')"
            @click="stepLightbox(1)"
          >
            <AppIcon name="chevron-right" :size="26" />
          </button>
        </div>
      </Transition>
    </Teleport>
  </div>
</template>
