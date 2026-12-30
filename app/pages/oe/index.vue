<script setup lang="ts">
interface OeEntry { oe: string; partNumber: string; handle: string }
interface OeGroup { category: string; entries: OeEntry[] }

const config = useRuntimeConfig()
const { t, lp } = useI18n()

const { data } = await useFetch<{ groups: OeGroup[]; total: number }>(
  '/api/oe-index',
  { key: 'oe-index' },
)

const groups = computed(() => data.value?.groups ?? [])
const total = computed(() => data.value?.total ?? 0)

useSeoMeta({
  title: () => t('All OE reference numbers'),
  description: () => t('Find the VAKTRA equivalent for any OE number. Each reference links to fitment data, interchangeable numbers and a quote form.'),
  ogTitle: () => `${t('All OE reference numbers')} | VAKTRA`,
  ogDescription: () => t('Find the VAKTRA equivalent for any OE number. Each reference links to fitment data, interchangeable numbers and a quote form.'),
  ogType: 'website',
})

const breadcrumbLd = computed(() => ({
  '@context': 'https://schema.org',
  '@type': 'BreadcrumbList',
  itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'Home', item: `${config.public.siteUrl}/` },
    { '@type': 'ListItem', position: 2, name: 'Products', item: `${config.public.siteUrl}/products` },
    { '@type': 'ListItem', position: 3, name: 'OE cross-reference', item: `${config.public.siteUrl}/oe` },
  ],
}))

useHead({
  script: [{ type: 'application/ld+json', innerHTML: () => JSON.stringify(breadcrumbLd.value) }],
})
</script>

<template>
  <div class="oe-hub">
    <nav class="oe-hub__crumbs v-container" aria-label="Breadcrumb">
      <NuxtLink :to="lp('/')">{{ t('Home') }}</NuxtLink>
      <span>/</span>
      <NuxtLink :to="lp('/products')">{{ t('Products') }}</NuxtLink>
      <span>/</span>
      <span aria-current="page">{{ t('OE cross-reference') }}</span>
    </nav>

    <section class="pg-hero">
      <div class="v-container">
        <span class="v-eyebrow">{{ t('OE cross-reference') }}</span>
        <h1 class="pg-hero__title">{{ t('All OE reference numbers') }}</h1>
        <p class="pg-hero__description">
          {{ t('Find the VAKTRA equivalent for any OE number. Each reference links to fitment data, interchangeable numbers and a quote form.') }}
        </p>
        <div class="pg-hero__meta">
          <span>{{ total }} {{ t('OE numbers') }}</span>
          <span>{{ groups.length }} {{ t('categories') }}</span>
        </div>
      </div>
    </section>

    <section class="v-section">
      <div class="v-container">
        <div v-for="group in groups" :key="group.category" class="oe-hub__group">
          <h2>{{ t(group.category) }}</h2>
          <p class="oe-hub__count">{{ group.entries.length }} {{ t('OE numbers') }}</p>
          <ul class="oe-hub__list">
            <li v-for="entry in group.entries" :key="entry.oe">
              <NuxtLink :to="lp(`/oe/${encodeURIComponent(entry.oe)}`)">{{ entry.oe }}</NuxtLink>
              <span v-if="entry.partNumber" class="oe-hub__part">VAKTRA {{ entry.partNumber }}</span>
            </li>
          </ul>
        </div>

        <div v-if="!groups.length" class="cart-empty">
          <p>{{ t('Nothing in this category yet') }}</p>
          <NuxtLink :to="lp('/products')" class="v-btn v-btn--primary">{{ t('All products') }}</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.oe-hub__crumbs { display: flex; flex-wrap: wrap; gap: 8px; padding-block: 16px; font-size: 12px; color: var(--v-ink-faint); }
.oe-hub__crumbs a { color: var(--v-ink-soft); }
.oe-hub__crumbs a:hover { color: var(--v-accent); }
.oe-hub__group { margin-bottom: 44px; }
.oe-hub__group h2 { font-size: clamp(1.3rem, 2.4vw, 1.8rem); letter-spacing: -0.02em; }
.oe-hub__count { margin: 6px 0 16px; font-size: 0.86rem; color: var(--v-ink-faint); }
.oe-hub__list { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 8px 20px; margin: 0; padding: 0; list-style: none; }
.oe-hub__list li { display: flex; align-items: baseline; justify-content: space-between; gap: 10px; padding: 10px 14px; border: 1px solid var(--v-line); border-radius: var(--v-radius); background: var(--v-surface); font-size: 0.92rem; }
.oe-hub__list a { font-family: var(--v-font-mono, monospace); font-weight: 600; color: var(--v-accent); }
.oe-hub__list a:hover { text-decoration: underline; }
.oe-hub__part { font-size: 0.76rem; color: var(--v-ink-faint); white-space: nowrap; }
</style>
