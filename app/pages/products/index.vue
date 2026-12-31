<script setup lang="ts">
import type { CatalogCategory, ShopProduct } from '#shared/types'

const route = useRoute()
const router = useRouter()
const config = useRuntimeConfig()
const { t, lp } = useI18n()

// Fetched in parallel: both calls used to run one after the other on every SSR.
// The categories key matches SiteHeader's fetch, so Nuxt reuses that payload.
const [{ data: catalog }, { data: categoryData }] = await Promise.all([
  useFetch<{ source: string; products: ShopProduct[] }>('/api/products', { key: 'catalogue-products' }),
  useFetch<{ categories: CatalogCategory[] }>('/api/categories', { key: 'catalog-categories' }),
])

const products = computed(() => catalog.value?.products ?? [])
const categories = computed(() => categoryData.value?.categories ?? [])
const categoryOptions = computed(() => categories.value.map((item) => ({ label: t(item.label), value: item.id })))


const activeCategory = computed(() => String(route.query.category ?? ''))
const activeSearch = computed(() => String(route.query.q ?? '').trim())
const searchInput = ref(activeSearch.value)

const activeLabel = computed(() => {
  if (activeSearch.value) return t('Search:') + ' ' + activeSearch.value
  if (!activeCategory.value) return t('All products')
  const label = categories.value.find((item) => item.id === activeCategory.value)?.label ?? 'All products'
  return t(label)
})

const filtered = computed(() => {
  return products.value.filter((product) => {
    const typeSlug = product.productType.toLowerCase().replace(/[^a-z0-9]+/g, '-')
    const matchesCategory = !activeCategory.value ||
      product.tags.includes(activeCategory.value) ||
      typeSlug === activeCategory.value ||
      typeSlug.includes(activeCategory.value)
    const query = activeSearch.value.toLowerCase()
    const matchesSearch = !query ||
      `${product.title} ${product.description} ${product.productType} ${product.tags.join(' ')}`
        .toLowerCase()
        .includes(query)
    return matchesCategory && matchesSearch
  })
})

function selectCategory(id: string) {
  router.push({ path: lp('/products'), query: { ...(id ? { category: id } : {}), ...(activeSearch.value ? { q: activeSearch.value } : {}) } })
}

function searchProducts() {
  const query = searchInput.value.trim()
  router.push({ path: lp('/products'), query: { ...(activeCategory.value ? { category: activeCategory.value } : {}), ...(query ? { q: query } : {}) } })
}

const title = computed(() =>
  activeCategory.value || activeSearch.value ? `${activeLabel.value} — ${t('Products')}` : t('Products'),
)

useSeoMeta({
  // The global titleTemplate in nuxt.config.ts appends " | VAKTRA" — do not add it here again.
  title: () => title.value,
  description: () => t('Browse VAKTRA automotive sensors, switches, solenoid valves and pressure monitoring components.'),
  ogTitle: () => `${title.value} | VAKTRA`,
  ogDescription: () => t('OE-referenced sensors and control components for distributors, importers and workshop chains. Request wholesale pricing and fitment data.'),
  ogType: 'website',
})

// canonical is generated globally in app.vue (with locale prefix)
</script>

<template>
  <div>
    <section class="pg-hero">
      <div class="v-container">
        <span class="v-eyebrow">{{ t('Auto parts & accessories') }}</span>
        <a-typography-title :level="1" class="pg-hero__title">
          {{ activeLabel }}
        </a-typography-title>
        <a-typography-paragraph class="pg-hero__description">
          {{ t('Explore our automotive components. Share your vehicle details and target part number so our team can confirm fitment.') }}
        </a-typography-paragraph>
        <div class="pg-hero__meta">
          <span>{{ filtered.length }} {{ t('products') }}</span>
          <span>{{ t('Vehicle fitment varies by product') }}</span>
        </div>
      </div>
    </section>

    <section class="v-section">
      <div class="v-container">
        <div class="catalogue-controls">
          <form class="catalogue-controls__filter" @submit.prevent="searchProducts">
            <label class="catalogue-controls__label" for="catalogue-search">{{ t('Search parts') }}</label>
            <a-input-search
              id="catalogue-search"
              v-model:value="searchInput"
              :placeholder="t('Try “coolant sensor”, “reverse switch” or a part number')"
              :enter-button="t('Search')"
              @search="searchProducts"
            />
          </form>
          <div class="catalogue-controls__filter">
            <span class="catalogue-controls__label">{{ t('Filter by category') }}</span>
            <a-select
              id="catalogue-category"
              :value="activeCategory || undefined"
              :options="categoryOptions"
              :placeholder="t('All categories')"
              allow-clear
              show-search
              option-filter-prop="label"
              class="catalogue-controls__select"
              @change="selectCategory(String($event ?? ''))"
            />
          </div>
          <a-tag color="orange">{{ filtered.length }} {{ filtered.length === 1 ? t('item') : t('items') }}</a-tag>
        </div>


        <div class="catalogue-oe-hub">
          <span>{{ t('Looking for a specific OE number?') }}</span>
          <NuxtLink :to="lp('/oe')" class="v-btn v-btn--outline">{{ t('Browse by OE number') }} →</NuxtLink>
        </div>

        <div v-if="filtered.length" class="p-grid">
          <ProductCard v-for="product in filtered" :key="product.id" :product="product" />
        </div>

        <div v-else class="cart-empty">
          <a-empty :description="t('Nothing in this category yet')" />
          <p>{{ t('Try a different search or category, or ask our team for help finding the right fit.') }}</p>
          <NuxtLink :to="lp('/contact')" class="v-btn v-btn--primary">{{ t('Talk to the team') }}</NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>
