<script setup lang="ts">
import type { ShopProduct } from '#shared/types'

const props = defineProps<{ product: ShopProduct }>()
const { t, lp } = useI18n()

const flag = computed(() => {
  if (props.product.tags.includes('New Release')) return t('New')
  if (props.product.tags.includes('Best Seller')) return t('Best seller')
  return null
})

const short = computed(() => {
  const text = props.product.description || ''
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
      <h3 class="p-card__title">{{ product.title }}</h3>
      <p class="p-card__desc">{{ short }}</p>

      <div class="p-card__foot">
        <span class="p-card__price">{{ t('Request a quote') }}</span>
        <span class="p-card__cta">{{ t('View details') }}</span>
      </div>
    </div>
  </NuxtLink>
</template>
