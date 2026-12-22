<script setup lang="ts">
const config = useRuntimeConfig()
const { t, lp } = useI18n()

const ogImage = `${config.public.siteUrl}/og/og-cover.jpg`

// Procurement FAQ — rendered as visible Q&A text and emitted as FAQPage schema.
// Answers are general company/trade policy (not product data), kept concise and
// factual so answer engines can quote them directly.
const faqList = computed(() => [
  {
    q: t('What is the minimum order quantity (MOQ)?'),
    a: t('MOQ is confirmed per part number on the quotation. Trial orders are welcome — tell us the part, your target quantity and destination market, and we will confirm what is possible.'),
  },
  {
    q: t('How do I confirm that a part fits my vehicle?'),
    a: t('Send us the OE number stamped on your original part, or a photo of the part and connector, plus your vehicle make, model and year. Our team cross-checks the reference and confirms fitment before you order.'),
  },
  {
    q: t('Can I get a sample before placing a volume order?'),
    a: t('Yes. Samples are available for fitment verification. Mention the part number and your intended volume in your enquiry and we will include sample options in the quotation.'),
  },
  {
    q: t('What trade terms and shipping documents do you provide?'),
    a: t('We quote on the Incoterms that suit your logistics — typically FOB from a major Chinese port, with CIF or EXW on request. Commercial invoice, packing list and certificate of origin are prepared with every order.'),
  },
  {
    q: t('What packaging can you supply?'),
    a: t('Standard neutral white-box packing, VAKTRA-branded packing and fully customized OEM packaging are available for volume orders. Every box carries an SKU and OE-number barcode label.'),
  },
  {
    q: t('How quickly will I receive a quotation?'),
    a: t('Email sales@vaktraparts.com with your part numbers and volumes and we will reply with a written quotation, including pricing, MOQ, lead time and warranty terms, within 24 hours.'),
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

useHead({
  script: [
    { type: 'application/ld+json', innerHTML: () => JSON.stringify(faqLd.value) },
  ],
})

const channels = computed(() => [
  ...(config.public.email
    ? [{
        icon: 'mail',
        title: t('Email'),
        value: config.public.email,
        action: `mailto:${config.public.email}`,
        label: t('Send an email'),
      }]
    : []),
  ...(config.public.phone
    ? [{
        icon: 'phone',
        title: t('Phone'),
        value: config.public.phone,
        action: `tel:${config.public.phone}`,
        label: t('Call us'),
      }]
    : []),
  ...(config.public.whatsapp
    ? [{
        icon: 'whatsapp',
        title: 'WhatsApp',
        value: t('Chat with our export team'),
        action: `https://wa.me/${config.public.whatsapp}`,
        label: t('Message us'),
      }]
    : []),
])

useSeoMeta({
  title: () => t('Help & support'),
  description: () => t('OE cross-reference checks, quotations with full trade terms, shipping documents and after-shipment support for wholesale buyers.'),
  ogTitle: () => t('VAKTRA Support'),
  ogDescription: () => t('Procurement support for wholesale buyers — from enquiry to shipment.'),
  ogType: 'website',
  ogImage,
})

// canonical is generated globally in app.vue (with locale prefix)
</script>

<template>
  <div>
    <section class="pg-hero">
      <div class="v-container">
        <span class="v-eyebrow">{{ t('Help & support') }}</span>
        <h1>{{ t('Procurement') }} <br> {{ t('support.') }}</h1>
        <p>{{ t('Need a cross-reference checked, a quotation with full terms, or shipping documents prepared? Start here.') }}</p>
      </div>
    </section>

    <section class="v-section">
      <div class="v-container">
        <div v-if="channels.length" class="sp-grid">
          <a
            v-for="channel in channels"
            :key="channel.title"
            :href="channel.action"
            class="sp-card"
            :target="channel.action.startsWith('http') ? '_blank' : undefined"
            :rel="channel.action.startsWith('http') ? 'noopener' : undefined"
          >
            <span class="sp-card__icon"><AppIcon :name="channel.icon" :size="18" /></span>
            <h2>{{ channel.title }}</h2>
            <p>{{ channel.value }}</p>
            <span class="p-card__cta">{{ channel.label }} →</span>
          </a>
        </div>
        <div v-else class="cart-empty">
          <h2>{{ t('Direct contact details are being finalised') }}</h2>
          <p>{{ t('Use the enquiry form — it reaches the same export team.') }}</p>
          <NuxtLink :to="lp('/contact')" class="v-btn v-btn--primary">{{ t('Contact us') }}</NuxtLink>
        </div>
      </div>
    </section>

    <section class="v-section support-guide">
      <div class="v-container">
        <header class="lp-section-head">
          <span class="v-eyebrow">{{ t('Before you enquire') }}</span>
          <h2>{{ t('What to include in your enquiry') }}</h2>
          <p class="v-lead">{{ t('Include the details below and your first quotation will arrive with complete terms — not a round of follow-up questions.') }}</p>
        </header>

        <div class="lp-grid lp-grid--3">
          <article class="lp-feature">
            <span class="support-guide__number">01</span>
            <h3>{{ t('The part number') }}</h3>
            <p>{{ t('Send the OE number, factory number or cross reference — or a photo of the part and its connector. We verify fitment and alternatives before quoting.') }}</p>
          </article>
          <article class="lp-feature">
            <span class="support-guide__number">02</span>
            <h3>{{ t('Your programme') }}</h3>
            <p>{{ t('Tell us your target volumes, order frequency and destination market so we can quote MOQ, lead time and packing that actually fit.') }}</p>
          </article>
          <article class="lp-feature">
            <span class="support-guide__number">03</span>
            <h3>{{ t('Shipping & documents') }}</h3>
            <p>{{ t('Incoterms, packing specification and export documents (commercial invoice, packing list, certificate of origin) are confirmed with every order.') }}</p>
          </article>
        </div>

        <div class="ab-cta support-cta">
          <span class="v-eyebrow">{{ t('Ready to start?') }}</span>
          <h2>{{ t('Send your part numbers.') }}</h2>
          <p>{{ t('We will come back with availability, pricing and full trade terms.') }}</p>
          <div class="ab-cta__actions">
            <NuxtLink :to="lp('/contact')" class="v-btn v-btn--primary v-btn--lg">
              {{ t('Send an enquiry') }} <AppIcon name="arrow-right" :size="16" />
            </NuxtLink>
            <NuxtLink :to="lp('/trade-terms')" class="v-btn v-btn--outline v-btn--lg">{{ t('Read trade terms') }}</NuxtLink>
          </div>
        </div>
      </div>
    </section>

    <section class="v-section sp-faq-section">
      <div class="v-container">
        <header class="lp-section-head">
          <span class="v-eyebrow">{{ t('Questions') }}</span>
          <h2>{{ t('Frequently asked questions') }}</h2>
          <p class="v-lead">{{ t('Quick answers to the questions wholesale buyers ask us most.') }}</p>
        </header>

        <div class="sp-faq">
          <details v-for="item in faqList" :key="item.q" class="sp-faq__item">
            <summary>{{ item.q }}</summary>
            <p class="sp-faq__answer">{{ item.a }}</p>
          </details>
        </div>

        <p class="sp-faq__foot">
          {{ t('Still need help?') }}
          <NuxtLink :to="lp('/contact')">{{ t('Contact us') }} →</NuxtLink>
        </p>
      </div>
    </section>
  </div>
</template>

<style scoped>
.pg-hero h1 { margin-top: 15px; font-size: clamp(3rem, 7vw, 5.5rem); line-height: .9; text-transform: uppercase; }
.pg-hero p { max-width: 600px; margin-top: 20px; color: var(--v-ink-soft); font-size: 16px; }
.support-guide { padding-top: 0; }
.support-guide__number { display: block; margin-bottom: 20px; color: var(--v-green); font-size: 12px; font-weight: 800; letter-spacing: .12em; }
.support-cta { margin-top: 55px; }
@media (max-width: 700px) { .support-cta { margin-top: 36px; } }
</style>
