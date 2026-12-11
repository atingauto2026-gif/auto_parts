<script setup lang="ts">
const { t } = useI18n()
await navigateTo('/products', { redirectCode: 301 })
</script>

<template>
  <div class="v-container" style="padding-block: 72px">
    <h1>{{ t('Shopping cart is no longer available') }}</h1>
    <p>{{ t('VAKTRA now handles product enquiries directly. Browse the catalogue or request a quote.') }}</p>
    <NuxtLink to="/products" class="v-btn v-btn--primary">{{ t('Browse products') }}</NuxtLink>
  </div>
</template>
