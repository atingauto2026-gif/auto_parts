<script setup lang="ts">
import type { CatalogCategory } from '#shared/types'

const config = useRuntimeConfig()
const router = useRouter()
const { t, lp } = useI18n()
const search = ref('')

// Same key as SiteHeader's fetch: Nuxt renders the header first, so this
// reuses that payload instead of requesting /api/categories a second time.
const { data: categoryData } = await useFetch<{ categories: CatalogCategory[] }>(
  '/api/categories',
  { key: 'catalog-categories' },
)

const categories = computed(() => categoryData.value?.categories ?? [])

// Headline numbers shown in the dark band below the categories. Keep these
// in step with the facts on /about.
const stats = [
  { icon: 'global', value: '80+', label: 'Countries served' },
  { icon: 'experiment', value: '25+', label: 'Years experience' },
  { icon: 'shield', value: '10+', label: 'Patents' },
  { icon: 'users', value: '50+', label: 'Team members' },
]

function findParts() {
  const query = search.value.trim()
  router.push({ path: lp('/products'), query: query ? { q: query } : {} })
}

useSeoMeta({
  title: () => t('Automotive sensors & control components'),
  description: () => t('OE-referenced automotive sensors, switches, solenoid valves and pressure monitoring components for wholesale buyers. Request pricing, MOQ and fitment support.'),
  ogTitle: () => t('VAKTRA — automotive sensors & control components'),
  ogDescription: () => t('OE-referenced sensors, switches and control components for distributors, importers and workshop chains. Wholesale enquiries welcome.'),
  ogType: 'website',
  ogImage: `${config.public.siteUrl}/og/og-cover.jpg`,
})

// canonical is generated globally in app.vue (with locale prefix)
</script>

<template>
  <div class="store-home">
    <div class="home-announcement">
      <span>{{ t('Automotive components for global applications') }}</span>
      <span class="home-announcement__dot">·</span>
      <span>{{ t('OE references · Technical support · Wholesale enquiries') }}</span>
    </div>

    <section class="home-hero">
      <img
        class="home-hero__image"
        src="/og/hero-sensors.webp"
        :alt="t('Automotive sensors and switches — coolant temperature, oil pressure, thermo switches and TPMS')"
        fetchpriority="high"
      >
      <div class="home-hero__shade"></div>
      <div class="home-container home-hero__content">
        <p class="home-kicker"><span></span>{{ t('Coolant temp · Oil pressure · Thermo switches · TPMS') }}</p>
        <h1>{{ t('Automotive Sensors') }} <br><em> {{ t('& Switches.') }}</em></h1>
        <p class="home-hero__text">
          {{ t('Machined and tested in our own workshop since 1999. Search by OE number, get a quote, ship with confidence.') }}
        </p>
        <form class="home-search" role="search" @submit.prevent="findParts">
          <label class="v-sr-only" for="part-search">{{ t('Search auto parts and accessories') }}</label>
          <input
            id="part-search"
            v-model="search"
            type="search"
            :placeholder="t('Search by product name, OE number or part number')"
          >
          <button type="submit" :aria-label="t('Search')">
            <span>{{ t('Search catalogue') }}</span>
            <AppIcon name="arrow-right" :size="17" />
          </button>
        </form>
        <div class="home-hero__links">
          <NuxtLink :to="lp('/products')">{{ t('Explore components') }} <AppIcon name="arrow-right" :size="14" /></NuxtLink>
          <span>{{ t('Popular: Coolant sensors · Solenoid valves · TPMS') }}</span>
        </div>
      </div>
      <div class="home-hero__index">{{ t('01 / ENGINEERED FOR PERFORMANCE') }}</div>
    </section>

    <section class="home-assurance" aria-label="Why buyers work with us">
      <div class="home-container home-assurance__grid">
        <div><span class="home-assurance__mark">01</span><p><strong>{{ t('OE-referenced catalogue') }}</strong><small>{{ t('Fitment checked before listing') }}</small></p></div>
        <div><span class="home-assurance__mark">02</span><p><strong>{{ t('Wholesale-ready supply') }}</strong><small>{{ t('MOQ, lead time and packing confirmed at quotation') }}</small></p></div>
        <div><span class="home-assurance__mark">03</span><p><strong>{{ t('Technical support') }}</strong><small>{{ t('Application and cross-reference help from our team') }}</small></p></div>
      </div>
    </section>

    <section class="home-section home-categories">
      <div class="home-container">
        <div class="home-section__head">
          <div>
            <p class="home-kicker home-kicker--dark"><span></span>{{ t('Our product range') }}</p>
            <h2>{{ t('Explore product categories') }}</h2>
          </div>
          <NuxtLink :to="lp('/products')" class="home-text-link">{{ t('Browse categories') }} <AppIcon name="arrow-right" :size="15" /></NuxtLink>
        </div>
        <div class="home-category-grid">
          <NuxtLink
            v-for="(category, index) in categories"
            :key="category.id"
            :to="lp(`/products?category=${category.id}`)"
            class="home-category"
          >
            <img :src="category.image" :alt="t(category.label)" loading="lazy">
            <span class="home-category__number">0{{ index + 1 }}</span>
            <span class="home-category__label">{{ t(category.label) }}</span>
            <span class="home-category__arrow"><AppIcon name="arrow-right" :size="17" /></span>
          </NuxtLink>
        </div>
      </div>
    </section>

    <section class="home-stats" aria-label="VAKTRA in numbers">
      <div class="home-container home-stats__grid">
        <div v-for="stat in stats" :key="stat.label" class="home-stat">
          <AppIcon :name="stat.icon" :size="34" :stroke-width="1.6" />
          <strong>{{ stat.value }}</strong>
          <span>{{ t(stat.label) }}</span>
        </div>
      </div>
    </section>

    <section class="home-callout">
      <div class="home-callout__image">
        <!-- Toyota RAV4, the world's best-selling SUV — the kind of car the parts
             on this site are fitted to. Photo: Stephen Andrews / Pexels (Pexels
             licence, free for commercial use, no attribution required). -->
        <img
          src="/home/toyota-rav4.webp"
          :alt="t('Toyota RAV4 — one of the world\'s best-selling cars')"
          width="1600"
          height="1065"
          loading="lazy"
        >
      </div>
      <div class="home-callout__copy">
        <p class="home-kicker"><span></span>{{ t('Need help identifying a part?') }}</p>
        <h2>{{ t('Find') }}<br><em>{{ t('the right part.') }}</em></h2>
        <p>{{ t('Send us the OE number, factory number or an application photo. Our team will cross-reference the correct component and confirm availability.') }}</p>
        <NuxtLink :to="lp('/contact')" class="home-button">{{ t('Request a quotation') }} <AppIcon name="arrow-right" :size="16" /></NuxtLink>
      </div>
    </section>

    <section class="home-bottom">
      <div class="home-container home-bottom__inner">
        <div><span>{{ t('PRECISION PARTS.') }}</span><span>{{ t('BUILT TO PERFORM.') }}</span></div>
        <NuxtLink :to="lp('/products')" class="home-bottom__link">{{ t('Request a product quote') }} <AppIcon name="arrow-right" :size="16" /></NuxtLink>
      </div>
    </section>
  </div>
</template>

<style scoped>
.store-home {
  --home-ink: #17212a;
  --home-muted: #66737d;
  --home-accent: #d97732;
  --home-paper: #f1f3f4;
  color: var(--home-ink);
}

.home-container { width: min(1240px, calc(100% - 48px)); margin-inline: auto; }
.home-announcement {
  display: flex; justify-content: center; gap: 10px; padding: 10px 20px;
  background: #d97732; color: #fff; font-size: 11px; font-weight: 700;
  letter-spacing: .12em; text-transform: uppercase;
}
.home-announcement__dot { opacity: .7; }
.home-hero {
  position: relative; display: flex; align-items: center; min-height: min(620px, 70vw);
  overflow: hidden; color: #fff;
  background: radial-gradient(1100px 600px at 78% 45%, #233849 0%, #17212a 55%, #10171c 100%);
}
.home-hero__image, .home-hero__shade { position: absolute; inset: 0; }
.home-hero__image {
  left: auto; right: 0; width: 78%; height: 100%;
  object-fit: contain; object-position: right center; pointer-events: none;
}
.home-hero__shade {
  background: linear-gradient(90deg, #111a21 0%, rgba(17,26,33,.92) 30%, rgba(17,26,33,.25) 62%, transparent 100%);
}
.home-hero__content { position: relative; z-index: 1; padding-block: 92px 100px; }
.home-kicker {
  display: flex; align-items: center; gap: 10px; color: #e79a63;
  font-size: 11px; font-weight: 800; letter-spacing: .16em; text-transform: uppercase;
}
.home-kicker > span { width: 24px; height: 2px; background: currentColor; }
.home-hero h1 {
  margin-top: 23px; max-width: 680px; font-family: var(--v-font-display);
  font-size: clamp(2.9rem, 6.2vw, 5.6rem); font-weight: 800; line-height: .94;
  letter-spacing: -.045em; text-transform: uppercase;
}
.home-hero h1 em, .home-callout h2 em { color: #e79a63; font-style: normal; }
.home-hero__text { max-width: 440px; margin-top: 25px; color: rgba(255,255,255,.77); font-size: 16px; }
.home-search {
  display: flex; width: min(560px, 100%); margin-top: 31px; padding: 5px;
  border: 1px solid rgba(255,255,255,.25); border-radius: 3px; background: rgba(255,255,255,.97);
}
.home-search input { min-width: 0; flex: 1; padding: 0 15px; border: 0; outline: 0; background: transparent; color: #17212a; font-size: 14px; }
.home-search button, .home-button {
  display: inline-flex; align-items: center; justify-content: center; gap: 12px;
  padding: 13px 17px; border: 0; border-radius: 3px; background: #d97732;
  color: #fff; font-size: 12px; font-weight: 800; white-space: nowrap; cursor: pointer;
  transition: background .2s, transform .2s;
}
.home-search button:hover, .home-button:hover { background: #ad5620; color: #fff; transform: translateY(-1px); }
.home-hero__links { display: flex; flex-wrap: wrap; align-items: center; gap: 20px; margin-top: 19px; color: rgba(255,255,255,.6); font-size: 11px; }
.home-hero__links a { display: inline-flex; align-items: center; gap: 8px; color: #fff; font-weight: 700; }
.home-hero__index { position: absolute; right: 30px; bottom: 28px; color: rgba(255,255,255,.7); font-size: 10px; font-weight: 700; letter-spacing: .16em; }
.home-assurance { background: #151d23; color: #fff; }
.home-assurance__grid { display: grid; grid-template-columns: repeat(3, 1fr); }
.home-assurance__grid > div { display: flex; align-items: center; gap: 16px; padding: 25px 28px; border-right: 1px solid rgba(255,255,255,.12); }
.home-assurance__grid > div:first-child { padding-left: 0; }
.home-assurance__grid > div:last-child { border: 0; }
.home-assurance__mark { color: #f0784d; font-family: var(--v-font-display); font-size: 23px; font-weight: 800; }
.home-assurance strong, .home-assurance small { display: block; }
.home-assurance strong { font-size: 12px; }
.home-assurance small { margin-top: 2px; color: rgba(255,255,255,.56); font-size: 11px; }
.home-section { padding: clamp(64px, 8vw, 102px) 0; }
.home-categories { background: var(--home-paper); }
.home-section__head { display: flex; align-items: end; justify-content: space-between; gap: 24px; margin-bottom: 30px; }
.home-kicker--dark { color: #d97732; }
.home-section__head h2 { margin-top: 11px; font-size: clamp(2.2rem, 4vw, 3.8rem); line-height: .96; letter-spacing: -.04em; text-transform: uppercase; }
.home-text-link { display: inline-flex; align-items: center; gap: 9px; color: #34414a; font-size: 12px; font-weight: 700; }
.home-text-link:hover { color: var(--home-accent); }
.home-category-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
.home-category { position: relative; display: block; min-height: 225px; overflow: hidden; border-radius: 3px; background: #292f32; color: #fff; }
.home-category::after { position: absolute; inset: 0; content: ""; background: linear-gradient(0deg, rgba(11,14,15,.8), transparent 65%); }
.home-category img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; transition: transform .45s; }
.home-category:hover img { transform: scale(1.05); }
.home-category__number, .home-category__label, .home-category__arrow { position: absolute; z-index: 1; }
.home-category__number { top: 16px; left: 17px; color: rgba(255,255,255,.75); font-size: 10px; letter-spacing: .1em; }
.home-category__label { bottom: 19px; left: 18px; font-size: 18px; font-weight: 800; letter-spacing: -.02em; text-transform: uppercase; }
.home-category__arrow { right: 16px; bottom: 17px; display: grid; width: 31px; height: 31px; place-items: center; border: 1px solid rgba(255,255,255,.55); border-radius: 50%; transition: background .2s, border .2s; }
.home-category:hover .home-category__arrow { border-color: var(--home-accent); background: var(--home-accent); }
.home-stats { background: #0f1519; color: #fff; }
.home-stats__grid { display: grid; grid-template-columns: repeat(4, 1fr); }
.home-stat {
  display: flex; flex-direction: column; align-items: center; gap: 16px;
  padding: clamp(38px, 5vw, 62px) 18px; border-right: 1px solid rgba(255,255,255,.1);
  text-align: center;
}
.home-stat:last-child { border-right: 0; }
.home-stat svg { color: #38bdf8; }
.home-stat strong {
  font-family: var(--v-font-display); font-size: clamp(2.6rem, 4.6vw, 3.9rem);
  font-weight: 800; line-height: 1; letter-spacing: -.02em;
}
.home-stat span { color: rgba(255,255,255,.6); font-size: 11px; font-weight: 700; letter-spacing: .14em; text-transform: uppercase; }
.home-callout { display: grid; min-height: 480px; grid-template-columns: 1fr 1fr; background: #151d23; color: #fff; }
.home-callout__image { min-height: 380px; background: #151d23; }
.home-callout__image img { width: 100%; height: 100%; object-fit: cover; object-position: center; }
.home-callout__copy { display: flex; flex-direction: column; align-items: flex-start; justify-content: center; padding: clamp(38px, 7vw, 96px); }
.home-callout h2 { margin-top: 19px; font-size: clamp(3rem, 5.2vw, 5.7rem); line-height: .88; letter-spacing: -.05em; text-transform: uppercase; }
.home-callout__copy > p:not(.home-kicker) { max-width: 420px; margin-top: 19px; color: rgba(255,255,255,.67); font-size: 14px; }
.home-button { margin-top: 25px; }
.home-bottom { background: #d97732; color: #fff; }
.home-bottom__inner { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding-block: 40px; }
.home-bottom__inner > div { display: flex; flex-direction: column; font-family: var(--v-font-display); font-size: clamp(2rem, 4.5vw, 4rem); font-weight: 800; line-height: .88; letter-spacing: -.04em; }
.home-bottom__link { display: inline-flex; align-items: center; gap: 12px; padding: 13px 16px; border: 1px solid rgba(255,255,255,.55); border-radius: 5px; font-size: 12px; font-weight: 700; }
.home-bottom__link:hover { background: #fff; color: #b85d25; }

@media (max-width: 760px) {
  .home-container { width: min(100% - 36px, 600px); }
  .home-announcement { gap: 7px; font-size: 9px; letter-spacing: .08em; }
  .home-hero { min-height: 640px; }
  .home-hero__image { width: 100%; object-position: 78% 88%; opacity: .85; }
  .home-hero__shade { background: linear-gradient(180deg, rgba(17,26,33,.94) 0%, rgba(17,26,33,.82) 52%, rgba(17,26,33,.35) 100%); }
  .home-hero__content { padding-block: 75px 92px; }
  .home-hero h1 { font-size: clamp(2.3rem, 9vw, 3.6rem); line-height: .98; }
  .home-hero__text { max-width: 330px; font-size: 14px; }
  .home-search { margin-top: 24px; }
  .home-search input { padding-inline: 10px; font-size: 12px; }
  .home-search button { gap: 7px; padding-inline: 11px; font-size: 11px; }
  .home-hero__links { gap: 12px; }
  .home-hero__links span { max-width: 190px; }
  .home-hero__index { right: 18px; bottom: 18px; }
  .home-assurance__grid { grid-template-columns: 1fr; padding-block: 8px; }
  .home-assurance__grid > div, .home-assurance__grid > div:first-child { padding: 14px 0; border-right: 0; border-bottom: 1px solid rgba(255,255,255,.12); }
  .home-assurance__grid > div:last-child { border-bottom: 0; }
  .home-section__head { align-items: flex-start; flex-direction: column; gap: 14px; }
  .home-section__head h2 { font-size: 2.5rem; }
  .home-category-grid { grid-template-columns: repeat(2, 1fr); gap: 9px; }
  .home-category { min-height: 165px; }
  .home-category__label { right: 42px; bottom: 14px; left: 13px; font-size: 14px; }
  .home-category__number { top: 12px; left: 13px; }
  .home-category__arrow { right: 10px; bottom: 10px; width: 27px; height: 27px; }
  .home-stats__grid { grid-template-columns: repeat(2, 1fr); }
  .home-stat { padding: 30px 12px; border-bottom: 1px solid rgba(255,255,255,.1); }
  .home-stat:nth-child(2n) { border-right: 0; }
  .home-stat:nth-last-child(-n+2) { border-bottom: 0; }
  .home-stat strong { font-size: 2.4rem; }
  .home-callout { grid-template-columns: 1fr; }
  .home-callout__image { min-height: 250px; max-height: 300px; }
  .home-callout__copy { padding: 42px 24px 48px; }
  .home-callout h2 { font-size: 3.8rem; }
  .home-bottom__inner { align-items: flex-start; flex-direction: column; }
}
</style>
