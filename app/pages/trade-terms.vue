<script setup lang="ts">
const config = useRuntimeConfig()
const { t, lp } = useI18n()
const trade = config.public.trade as Record<string, string>

const ogImage = `${config.public.siteUrl}/og/og-cover.jpg`

useSeoMeta({
  title: () => t('Trade terms'),
  description: () => t('How VAKTRA works with wholesale buyers: MOQ and trial orders, lead time, Incoterms, payment, packing and warranty — confirmed on every quotation.'),
  ogTitle: () => t('VAKTRA — trade terms for wholesale buyers'),
  ogDescription: () => t('MOQ, lead time, Incoterms, payment, packing and warranty — stated up front and confirmed on every quotation.'),
  ogType: 'website',
  ogImage,
})

// canonical is generated globally in app.vue (with locale prefix)
// Filled values come from nuxt.config.ts runtimeConfig.public.trade;
// empty values fall back to honest, non-invented wording.
const blocks = computed(() => [
  {
    number: '01',
    title: t('Orders & MOQ'),
    body: trade.moq || t('MOQs are confirmed per part number at quotation. Trial orders are welcome — tell us your target volume and we will confirm what is possible.'),
  },
  {
    number: '02',
    title: t('Lead time'),
    body: trade.leadTime || t('Lead time is confirmed with every order acknowledgement and depends on the part number and quantity.'),
  },
  {
    number: '03',
    title: t('Incoterms & shipping'),
    body: trade.incoterms || t('We quote on the Incoterms that suit your logistics — typically FOB from a major Chinese port, with CIF or EXW on request.'),
  },
  {
    number: '04',
    title: t('Payment'),
    body: trade.paymentTerms || t('Payment terms are confirmed at quotation. Bank transfer (T/T) is supported; other terms can be discussed for established programmes.'),
  },
  {
    number: '05',
    title: t('Quality & warranty'),
    body: trade.warranty || t('Warranty terms are stated on the quotation for each order and cover manufacturing defects.'),
  },
  {
    number: '06',
    title: t('Samples'),
    body: trade.samples || t('Samples are available for fitment verification before volume orders — mention it in your enquiry.'),
  },
])

const quotationIncludes = computed(() => [
  t('Part number and OE references'),
  t('Unit price and MOQ'),
  t('Lead time and stock position'),
  t('Packing specification and carton marks'),
  t('Incoterms and loading port'),
  t('Warranty terms'),
])
</script>

<template>
  <div class="tt-page">
    <section class="pg-hero">
      <div class="v-container">
        <span class="v-eyebrow">{{ t('Trade terms') }}</span>
        <h1>{{ t('Trade') }} <br> {{ t('terms.') }}</h1>
        <p>{{ t('Wholesale buyers should not have to ask for the basics. Here is how we work — and every quotation confirms the details in writing.') }}</p>
      </div>
    </section>

    <section class="v-section">
      <div class="v-container">
        <div class="lp-grid lp-grid--3">
          <article v-for="block in blocks" :key="block.number" class="lp-feature">
            <span class="tt-number">{{ block.number }}</span>
            <h3>{{ block.title }}</h3>
            <p>{{ block.body }}</p>
          </article>
        </div>

        <div class="tt-quote-note">
          <div class="tt-quote-note__copy">
            <span class="v-eyebrow">{{ t('Every quotation includes') }}</span>
            <h2>{{ t('All terms confirmed in writing') }}</h2>
          </div>
          <ul class="tt-quote-note__list">
            <li v-for="item in quotationIncludes" :key="item">
              <AppIcon name="check" :size="14" />
              <span>{{ item }}</span>
            </li>
          </ul>
        </div>

        <div class="tt-export">
          <div class="tt-export__copy">
            <span class="v-eyebrow">{{ t('Packing & export') }}</span>
            <h2>{{ t('Packing') }}<br><em>{{ t('and export.') }}</em></h2>
            <p>
              {{ t('Neutral boxes, barcode labels and your brand if you need it. Palletised and shrink-wrapped for sea or air freight — loaded the same way we have loaded containers since 1999.') }}
            </p>
            <div class="tt-export__badges">
              <div><strong>{{ t('Neutral / OEM boxes') }}</strong></div>
              <div><strong>{{ t('Barcode labelling') }}</strong></div>
              <div><strong>{{ t('Shrink-wrapped pallets') }}</strong></div>
            </div>
          </div>
          <figure class="tt-export__figure">
            <img src="/factory/export-pallets.webp" :alt="t('Wrapped and palletised export cartons, ready to load')" loading="lazy">
            <figcaption><strong>{{ t('Wrapped & palletised, ready to load') }}</strong></figcaption>
          </figure>
        </div>

        <div class="ab-cta tt-cta">
          <span class="v-eyebrow">{{ t('Next step') }}</span>
          <h2>{{ t('Contact us') }}</h2>
          <p>{{ t('We will come back with availability, pricing and these terms in writing.') }}</p>
          <div class="ab-cta__actions">
            <NuxtLink :to="lp('/contact')" class="v-btn v-btn--primary v-btn--lg">
              {{ t('Request a quotation') }} <AppIcon name="arrow-right" :size="16" />
            </NuxtLink>
            <NuxtLink :to="lp('/products')" class="v-btn v-btn--outline v-btn--lg">{{ t('Browse the catalogue') }}</NuxtLink>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.pg-hero h1 { margin-top: 15px; font-size: clamp(3rem, 7vw, 5.5rem); line-height: .9; text-transform: uppercase; }
.pg-hero p { max-width: 600px; margin-top: 20px; color: var(--v-ink-soft); font-size: 16px; }
.tt-number { display: block; margin-bottom: 20px; color: var(--v-green); font-size: 12px; font-weight: 800; letter-spacing: .12em; }
.tt-quote-note {
  display: grid; grid-template-columns: 1fr 1fr; gap: 40px; align-items: center;
  margin-top: clamp(48px, 6vw, 80px); padding: clamp(28px, 4vw, 56px);
  background: #191d1f; color: #fff; border-radius: 12px;
}
.tt-quote-note h2 { margin-top: 14px; font-size: clamp(2rem, 4vw, 3.2rem); line-height: .98; text-transform: uppercase; }
.tt-quote-note__list { display: grid; gap: 12px; }
.tt-quote-note__list li { display: flex; align-items: center; gap: 12px; font-size: 15px; }
.tt-quote-note__list li svg { color: #f0784d; flex-shrink: 0; }
.tt-export {
  display: grid; grid-template-columns: 1fr 1fr; gap: 44px; align-items: center;
  margin-top: clamp(48px, 6vw, 80px); padding: clamp(28px, 4vw, 56px);
  background: #191d1f; color: #fff; border-radius: 12px;
}
.tt-export h2 { margin-top: 14px; font-size: clamp(2rem, 4vw, 3.2rem); line-height: .98; text-transform: uppercase; }
.tt-export h2 em { color: #f0784d; font-style: normal; }
.tt-export__copy > p { margin-top: 18px; max-width: 520px; color: rgba(255,255,255,.66); font-size: 14px; line-height: 1.75; }
.tt-export__badges { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 24px; }
.tt-export__badges > div { padding: 12px 8px; border: 1px solid rgba(255,255,255,.16); border-radius: 8px; text-align: center; font-size: 12px; }
.tt-export__figure { position: relative; margin: 0; overflow: hidden; border-radius: 8px; }
.tt-export__figure img { width: 100%; height: 360px; object-fit: cover; display: block; }
.tt-export__figure figcaption { position: absolute; inset: auto 0 0; padding: 40px 16px 14px; color: #fff; background: linear-gradient(transparent, rgba(10,14,18,.85)); }
.tt-export__figure figcaption strong { display: block; font-size: 14px; }
.tt-export__figure figcaption span { display: block; margin-top: 3px; color: rgba(255,255,255,.7); font-size: 12px; }
.tt-cta { margin-top: 55px; }
@media (max-width: 820px) {
  .tt-quote-note { grid-template-columns: 1fr; gap: 26px; }
  .tt-export { grid-template-columns: 1fr; gap: 26px; }
  .tt-export__figure img { height: 260px; }
  .tt-cta { margin-top: 36px; }
}
</style>
