<script setup lang="ts">
import type { CatalogCategory } from '#shared/types'
import { stripLocalePrefix } from '~/composables/useI18n'

const route = useRoute()
const { t, lp } = useI18n()

const { data: catalog } = await useFetch<{
  categories: CatalogCategory[]
  storefrontConfigured: boolean
}>('/api/categories', { key: 'catalog-categories' })

const categories = computed(() => catalog.value?.categories ?? [])

// Keep the desktop Products dropdown complete even if the categories API is unavailable.
const productMenuCategories = [
  { id: 'coolant-temperature-sensor', label: 'Coolant Temperature Sensor' },
  { id: 'temperature-control-switch', label: 'Thermostatic Switch' },
  { id: 'reverse-light-switch', label: 'Reverse Light Switch' },
  { id: 'solenoid-valve', label: 'Solenoid Valve' },
  { id: 'oil-pressure-alarm', label: 'Oil Pressure Sensor' },
  { id: 'tire-pressure-sensor', label: 'Tire Pressure Sensor' },
]

const mobileOpen = ref(false)
const productsOpen = ref(false)
const dropdown = ref<HTMLElement | null>(null)

// Fixed navigation order: Home, Products (dropdown), Trade terms, Support, Contact, About.
// IMPORTANT: Do NOT re-add an Account link — permanently removed per user request.
const homeLink = { label: 'Home', to: '/' }
const navLinks = [
  { label: 'Trade terms', to: '/trade-terms' },
  { label: 'Support', to: '/support' },
  { label: 'Contact', to: '/contact' },
  { label: 'About', to: '/about' },
]

function isActive(path: string) {
  return stripLocalePrefix(route.path) === path
}

function closeAll() {
  mobileOpen.value = false
  productsOpen.value = false
}

function onDocumentClick(event: MouseEvent) {
  if (!productsOpen.value) return
  const target = event.target as Node
  if (dropdown.value && !dropdown.value.contains(target)) productsOpen.value = false
}

onMounted(() => document.addEventListener('click', onDocumentClick))
onBeforeUnmount(() => document.removeEventListener('click', onDocumentClick))
watch(() => route.fullPath, closeAll)
</script>

<template>
  <header class="site-header">
    <div class="v-container site-header__inner">
      <NuxtLink :to="lp('/')" class="site-header__logo" aria-label="VAKTRA home" @click="closeAll">
        <span class="site-logo-mark">V</span>
        <span class="site-logo-wordmark">VAKTRA<span>AUTO PARTS & ACCESSORIES</span></span>
      </NuxtLink>

      <nav class="site-header__nav" aria-label="Primary">
        <NuxtLink :to="lp(homeLink.to)" class="site-link" :class="{ 'is-active': isActive(homeLink.to) }">
          {{ t(homeLink.label) }}
        </NuxtLink>

        <div ref="dropdown" class="site-dropdown">
          <button
            type="button"
            class="site-link"
            :class="{ 'is-active': stripLocalePrefix(route.path).startsWith('/products') }"
            :aria-expanded="productsOpen"
            @click="productsOpen = !productsOpen"
          >
            {{ t('Products') }}
            <AppIcon
              name="chevron-down"
              :size="12"
              style="display: inline-block; vertical-align: -1px; margin-left: 3px"
            />
          </button>

          <div v-if="productsOpen" class="site-dropdown__menu">
            <NuxtLink :to="lp('/products')" class="site-dropdown__link" @click="productsOpen = false">
              <span>{{ t('All products') }}</span>
              <AppIcon name="arrow-right" :size="14" />
            </NuxtLink>
            <NuxtLink
              v-for="category in productMenuCategories"
              :key="category.id"
              :to="lp(`/products?category=${category.id}`)"
              class="site-dropdown__link"
              @click="productsOpen = false"
            >
              <span>{{ t(category.label) }}</span>
              <AppIcon name="chevron-right" :size="13" />
            </NuxtLink>
          </div>
        </div>

        <NuxtLink
          v-for="link in navLinks"
          :key="link.to"
          :to="lp(link.to)"
          class="site-link"
          :class="{ 'is-active': isActive(link.to) }"
        >
          {{ t(link.label) }}
        </NuxtLink>
      </nav>

      <div class="site-header__actions">
        <LanguageSwitcher />
        <ThemeToggle />

        <button
          type="button"
          class="site-icon-btn site-header__toggle"
          :aria-expanded="mobileOpen"
          aria-label="Menu"
          @click="mobileOpen = !mobileOpen"
        >
          <AppIcon :name="mobileOpen ? 'close' : 'menu'" :size="17" />
        </button>
      </div>
    </div>
  </header>

  <Transition name="site-mobile">
    <div v-if="mobileOpen" class="site-mobile">
      <NuxtLink :to="lp('/')" @click="closeAll">{{ t('Home') }}</NuxtLink>
      <NuxtLink :to="lp('/products')" @click="closeAll">{{ t('All products') }}</NuxtLink>
      <NuxtLink
        v-for="category in categories"
        :key="category.id"
        :to="lp(`/products?category=${category.id}`)"
        @click="closeAll"
      >
        {{ t(category.label) }}
      </NuxtLink>
      <NuxtLink v-for="link in navLinks" :key="link.to" :to="lp(link.to)" @click="closeAll">
        {{ t(link.label) }}
      </NuxtLink>
      <div class="site-mobile__lang"><LanguageSwitcher /></div>
    </div>
  </Transition>
</template>
