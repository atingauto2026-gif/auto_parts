<script setup lang="ts">
import type { ShopProduct } from '#shared/types'

const props = defineProps<{ product: ShopProduct }>()
const { t, lp } = useI18n()

const flag = computed(() => {
  if (props.product.tags.includes('New Release')) return t('New')
  if (props.product.tags.includes('Best Seller')) return t('Best seller')
  return null
})

// Titles are stored as "<code> — <English category>"; swap the category for
// its translation so a German card reads "HDDCF0001 — Magnetventil".
const titleText = computed(() => {
  const raw = props.product.title || ''
  const type = props.product.productType || ''
  return type && raw.includes(type) ? raw.replace(type, t(type)) : raw
})

// The stored description follows a fixed template ("Product category: … Part
// number: … OE reference numbers: … Vehicle applications: …"). Showing it raw
// leaks English template labels onto localised pages and truncates mid-word,
// so the card builds a short, translated line from the same facts instead.
const short = computed(() => {
  const text = props.product.description || ''
  const oeRaw = text.match(/OE reference numbers:\s*([^.]+)\./i)?.[1] ?? ''
  const oes = oeRaw.split('/').map((s) => s.trim()).filter(Boolean)
  const appsRaw = text.match(/Vehicle applications:\s*(.*?)\.\s*(?:Technical specifications:|$)/is)?.[1] ?? ''
  const makes = appsRaw.split(';').map((s) => s.trim().split('/')[0]?.trim() ?? '').filter(Boolean)
  const parts: string[] = []
  if (oes.length) {
    parts.push(`${t('OE ref.')} ${oes.slice(0, 3).join(' · ')}${oes.length > 3 ? ` +${oes.length - 3}` : ''}`)
  }
  if (makes.length) {
    parts.push(`${t('Fits')} ${makes.slice(0, 3).join(' · ')}${makes.length > 3 ? ' …' : ''}`)
  }
  if (parts.length) return parts.join('  ·  ')
  return text.length > 118 ? `${text.slice(0, 115).trimEnd()}…` : text
})
</script>

<template>
  <NuxtLink :to="lp(`/products/${product.handle}`)" class="p-card">
    <div class="p-card__media">
      <img
        v-if="product.featuredImage"
        :src="product.featuredImage.url"
        :alt="product.featuredImage.altText || product.title"
        width="950"
        height="960"
        loading="lazy"
      >
      <span v-if="flag" class="v-badge v-badge--solid p-card__flag">{{ flag }}</span>
    </div>

    <div class="p-card__body">
      <span class="p-card__cat">{{ product.productType ? t(product.productType) : t('Auto parts') }}</span>
      <h3 class="p-card__title">{{ titleText }}</h3>
      <p class="p-card__desc">{{ short }}</p>

      <div class="p-card__foot">
        <span class="p-card__price">{{ t('Request a quote') }}</span>
        <span class="p-card__cta">{{ t('View details') }}</span>
      </div>
    </div>
  </NuxtLink>
</template>
