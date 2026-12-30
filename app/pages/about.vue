<script setup lang="ts">
const config = useRuntimeConfig()
const { t, lp } = useI18n()
const company = config.public.company as Record<string, string>
const hasCompanyFacts = computed(() =>
  Boolean(
    company?.legalName || company?.foundedYear || company?.markets ||
    company?.addressLine || company?.factorySince,
  ),
)

const ogImage = `${config.public.siteUrl}/og/og-cover.jpg`

// Keep meta descriptions within ~158 characters in every language.
const clampDescription = (text: string, max = 158) =>
  text.length > max ? `${text.slice(0, max - 3).trimEnd()}…` : text

const aboutDescription = computed(() => clampDescription(
  t('VAKTRA is the export brand of Wenzhou Hongzhen Auto Parts Co., Ltd. — automotive sensors, switches and control components made in our Rui\'an factory since 1999, OE-referenced and fitment-checked.'),
))

useSeoMeta({
  title: () => t('About us'),
  description: () => aboutDescription.value,
  ogTitle: () => t('About VAKTRA'),
  ogDescription: () => clampDescription(t('OE-referenced automotive sensors and control components, produced in our own factory since 1999 and verified against OE and application data before listing.')),
  ogType: 'website',
  ogImage,
})

// canonical is generated globally in app.vue (with locale prefix)
const principles = computed(() => [
  {
    number: '01',
    title: t('Fitment verified'),
    text: t('Every part number is cross-checked against OE references and application data before it enters our catalogue. If fitment cannot be verified, we say so.'),
  },
  {
    number: '02',
    title: t('Focused product range'),
    text: t('We deliberately focus on a compact range — sensors, switches, solenoid valves and pressure monitoring — so quality control and availability stay in our own hands.'),
  },
  {
    number: '03',
    title: t('Clear answers'),
    text: t('Quotations state MOQ, lead time, packing and Incoterms up front. If a part is not a good match for your programme, we tell you before you order.'),
  },
])
</script>

<template>
  <div class="about-page">
    <section class="pg-hero">
      <div class="v-container">
        <span class="v-eyebrow">{{ t('About VAKTRA') }}</span>
        <h1>{{ t('Your automotive') }} <br> {{ t('sensor supplier.') }}</h1>
        <p>{{ t('VAKTRA is the export brand of Wenzhou Hongzhen Auto Parts Co., Ltd. — the trading company set up in 2025 by the same owners as our factory in Rui\'an, where automotive sensors, switches and control components have been manufactured since 1999.') }}</p>
      </div>
    </section>

    <section class="v-section">
      <div class="v-container about-intro">
        <div>
          <span class="v-eyebrow">{{ t('How we work') }}</span>
          <h2>{{ t('Our product catalogue') }}</h2>
        </div>
        <div class="about-intro__copy">
          <p>
            {{ t('Our factory in Rui\'an has been manufacturing automotive sensors, switches and control components since 1999. In 2025 the same owners set up Wenzhou Hongzhen Auto Parts Co., Ltd. to handle export sales directly, and VAKTRA is the brand it sells under. Same workshop, same people, same quality control — plus a dedicated export team for international buyers.') }}
          </p>
          <p>
            {{ t('Our catalogue is deliberately compact — six specialist categories instead of ten thousand listings — so that fitment data, stock position and packing quality are things we can stand behind on every order.') }}
          </p>
        </div>
      </div>
    </section>

    <section class="v-section about-factory">
      <div class="v-container about-factory__inner">
        <div class="about-factory__copy">
          <span class="v-eyebrow">{{ t('The factory behind VAKTRA') }}</span>
          <h2>{{ t('Our factory') }} <em>{{ t('since 1999.') }}</em></h2>
          <p>
            {{ t('The same workshop floor has been turning out precision components for over 25 years — first as an OEM supplier, today also under the VAKTRA name. Machines come and go, but the old ones never leave: they earned their place.') }}
          </p>
          <div class="about-factory__stats">
            <div><strong>1999</strong><span>{{ t('Founded') }}</span></div>
            <div><strong>25+</strong><span>{{ t('Years experience') }}</span></div>
            <div><strong>50+</strong><span>{{ t('Team members') }}</span></div>
            <div><strong>1</strong><span>{{ t('Workshop, no agents') }}</span></div>
          </div>
        </div>
        <figure class="about-factory__figure">
          <img src="/factory/punch-press.webp" :alt="t('Old press still working in our workshop')" loading="lazy">
          <figcaption><strong>{{ t('Veteran machinist, still on the workshop floor') }}</strong></figcaption>
        </figure>
      </div>
    </section>

    <section class="about-craft">
      <div class="v-container about-craft__inner">
        <figure class="about-craft__figure">
          <img src="/factory/soldering.webp" :alt="t('Hand soldering a sensor joint')" loading="lazy">
          <figcaption>{{ t('Soldered joint by soldered joint') }}</figcaption>
        </figure>
        <div class="about-craft__copy">
          <span class="v-eyebrow">{{ t('Craftsmanship') }}</span>
          <h2>{{ t('Assembly') }}<br><em>{{ t('and inspection.') }}</em></h2>
          <p>
            {{ t('CNC machines cut to tolerance, but a sensor is only as good as the hands that close it. Every joint is soldered, every lead dressed, every part looked at — the same way, by the same benches, since the first order in 1999. Slow where it matters, fast where it counts.') }}
          </p>
          <div class="about-craft__badges">
            <div><strong>{{ t('Hand-assembled') }}</strong></div>
            <div><strong>{{ t('Joint-inspected') }}</strong></div>
            <div><strong>{{ t('25-year workbenches') }}</strong></div>
          </div>
        </div>
      </div>
    </section>

    <section class="about-testing">
      <div class="v-container about-testing__inner">
        <figure class="about-testing__figure">
          <!-- 2026-12-30 testing photo. Falls back to the existing bench shot
               if testing-bench.jpg has not been uploaded to the server yet. -->
          <img
            src="/factory/testing-bench.jpg"
            :alt="t('Testing a switch on the test bench')"
            width="1200"
            height="1600"
            loading="lazy"
            onerror="this.onerror=null;this.src='/factory/pressure-bench.webp'"
          >
          <figcaption>{{ t('Test bench, Rui\'an workshop') }}</figcaption>
        </figure>
        <div class="about-testing__copy">
          <span class="v-eyebrow">{{ t('Testing') }}</span>
          <h2>{{ t('Tested') }}<br><em>{{ t('before it is packed.') }}</em></h2>
          <p>
            {{ t('Thermo switches and pressure switches are checked on this bench in our Rui\'an workshop — switch point, pressure and thread fit — before they go into stock. This is the actual bench the parts are tested on, not a stock photo.') }}
          </p>
          <div class="about-testing__badges">
            <div><strong>{{ t('Test bench') }}</strong><span>{{ t('Switch point, pressure and thread fit') }}</span></div>
            <div><strong>{{ t('Hand-tested') }}</strong><span>{{ t('One part at a time') }}</span></div>
            <div><strong>{{ t('Rui\'an workshop') }}</strong><span>{{ t('Assembled and tested on site') }}</span></div>
          </div>
        </div>
      </div>
    </section>

    <section v-if="hasCompanyFacts" class="v-section about-facts" :aria-label="t('Company information')">
      <div class="v-container">
        <span class="v-eyebrow">{{ t('Company facts') }}</span>
        <dl class="about-facts__grid">
          <div v-if="company.legalName"><dt>{{ t('Registered name') }}</dt><dd>{{ company.legalName }}</dd></div>
          <div v-if="company.foundedYear"><dt>{{ t('Company incorporated') }}</dt><dd>{{ company.foundedYear }}</dd></div>
          <div v-if="company.factorySince"><dt>{{ t('Factory established') }}</dt><dd>{{ company.factorySince }}</dd></div>
          <div v-if="company.markets"><dt>{{ t('Export markets') }}</dt><dd>{{ company.markets }}</dd></div>
          <div v-if="company.addressLine"><dt>{{ t('Registered address') }}</dt><dd>{{ company.addressLine }}</dd></div>
          <div v-if="company.registrationNo"><dt>{{ t('Registration no.') }}</dt><dd>{{ company.registrationNo }}</dd></div>
          <div v-if="company.vatId"><dt>{{ t('VAT / EORI') }}</dt><dd>{{ company.vatId }}</dd></div>
        </dl>
      </div>
    </section>

    <section class="about-principles">
      <div class="v-container">
        <div class="about-principles__head">
          <span class="v-eyebrow">{{ t('What buyers can expect') }}</span>
          <h2>{{ t('Our commitments') }}</h2>
        </div>
        <div class="about-principles__grid">
          <article v-for="item in principles" :key="item.number">
            <span>{{ item.number }}</span>
            <h3>{{ item.title }}</h3>
            <p>{{ item.text }}</p>
          </article>
        </div>
      </div>
    </section>

    <section class="v-section about-next">
      <div class="v-container about-next__inner">
        <div>
          <span class="v-eyebrow">{{ t('Start a conversation') }}</span>
          <h2>{{ t('Contact us') }}</h2>
        </div>
        <div>
          <NuxtLink :to="lp('/contact')" class="v-btn v-btn--primary v-btn--lg">
            {{ t('Request pricing & stock') }} <AppIcon name="arrow-right" :size="16" />
          </NuxtLink>
          <NuxtLink :to="lp('/trade-terms')" class="about-next__contact">
            {{ t('Read our trade terms first') }}
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.about-page .pg-hero { padding-block: 84px 76px; }
.about-page .pg-hero h1 { margin-top: 15px; font-size: clamp(3.2rem, 8vw, 6rem); line-height: .9; text-transform: uppercase; }
.about-page .pg-hero p { max-width: 580px; margin-top: 20px; color: var(--v-ink-soft); font-size: 17px; }
.about-factory { background: var(--v-bg-soft, #f7f6f3); }
.about-factory__inner { display: grid; grid-template-columns: 1fr 1fr; gap: 56px; align-items: center; }
.about-factory h2 { margin-top: 15px; font-size: clamp(2.2rem, 4vw, 3.6rem); line-height: .98; text-transform: uppercase; }
.about-factory h2 em, .about-craft h2 em { color: var(--v-green); font-style: normal; }
.about-factory__copy p { margin-top: 20px; max-width: 560px; color: var(--v-ink-soft); font-size: 15px; line-height: 1.75; }
.about-factory__stats { display: flex; gap: 34px; flex-wrap: wrap; margin-top: 30px; }
.about-factory__stats strong { display: block; color: var(--v-green); font-family: var(--v-font-display); font-size: 32px; font-weight: 800; line-height: 1; }
.about-factory__stats span { display: block; margin-top: 5px; color: var(--v-ink-soft); font-size: 11px; letter-spacing: .1em; text-transform: uppercase; }
.about-factory__figure, .about-craft__figure { position: relative; margin: 0; overflow: hidden; border-radius: 10px; }
.about-factory__figure img { width: 100%; height: 420px; object-fit: cover; display: block; }
.about-factory__figure figcaption { position: absolute; inset: auto 0 0; padding: 40px 18px 16px; color: #fff; background: linear-gradient(transparent, rgba(10,14,18,.88)); }
.about-factory__figure figcaption strong { display: block; font-size: 15px; }
.about-factory__figure figcaption span { display: block; margin-top: 3px; color: rgba(255,255,255,.7); font-size: 12px; }
.about-craft { padding: clamp(64px, 8vw, 100px) 0; background: #191d1f; color: #fff; }
.about-craft__inner { display: grid; grid-template-columns: 1fr 1fr; gap: 56px; align-items: center; }
.about-craft__figure img { width: 100%; height: 400px; object-fit: cover; display: block; }
.about-craft__figure figcaption { position: absolute; inset: auto 0 0; padding: 36px 16px 14px; color: #fff; background: linear-gradient(transparent, rgba(10,14,18,.8)); font-size: 13px; }
.about-craft h2 { margin-top: 15px; font-size: clamp(2.2rem, 4vw, 3.6rem); line-height: .98; text-transform: uppercase; }
.about-craft__copy > p { margin-top: 20px; max-width: 560px; color: rgba(255,255,255,.68); font-size: 15px; line-height: 1.75; }
.about-craft__badges { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 28px; }
.about-craft__badges > div { padding: 14px 10px; border: 1px solid rgba(255,255,255,.16); border-radius: 8px; text-align: center; }
.about-craft__badges strong { display: block; font-size: 13px; }
.about-craft__badges span { display: block; margin-top: 4px; color: rgba(255,255,255,.5); font-size: 11px; }
.about-testing { padding: clamp(64px, 8vw, 100px) 0; background: #fff; }
.about-testing__inner { display: grid; grid-template-columns: 1fr 1fr; gap: 56px; align-items: center; }
.about-testing__figure { position: relative; margin: 0; overflow: hidden; border-radius: 10px; background: #0f1519; }
.about-testing__figure img { width: 100%; height: 480px; object-fit: cover; object-position: center 62%; display: block; }
.about-testing__figure figcaption { position: absolute; inset: auto 0 0; padding: 40px 18px 16px; color: #fff; background: linear-gradient(transparent, rgba(10,14,18,.88)); font-size: 13px; }
.about-testing h2 { margin-top: 15px; font-size: clamp(2.2rem, 4vw, 3.6rem); line-height: .98; text-transform: uppercase; }
.about-testing h2 em { color: var(--v-green); font-style: normal; }
.about-testing__copy > p { margin-top: 20px; max-width: 560px; color: var(--v-ink-soft); font-size: 15px; line-height: 1.75; }
.about-testing__badges { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 28px; }
.about-testing__badges > div { padding: 14px 10px; border: 1px solid rgba(17,17,16,.14); border-radius: 8px; text-align: center; }
.about-testing__badges strong { display: block; font-size: 13px; }
.about-testing__badges span { display: block; margin-top: 4px; color: var(--v-ink-soft); font-size: 11px; }
.about-intro { display: grid; grid-template-columns: .9fr 1.1fr; gap: 60px; align-items: start; }
.about-intro h2, .about-principles__head h2, .about-next h2 { margin-top: 17px; font-size: clamp(2.2rem, 4vw, 3.8rem); line-height: .98; text-transform: uppercase; }
.about-intro__copy { display: grid; gap: 18px; max-width: 620px; color: var(--v-ink-soft); font-size: 15px; }
.about-facts__grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 26px; }
.about-facts__grid > div { padding: 18px 20px; border: 1px solid rgba(17,17,16,.14); border-radius: 8px; background: var(--v-bg-soft, #f7f6f3); }
.about-facts dt { font-size: 11px; font-weight: 800; letter-spacing: .12em; text-transform: uppercase; color: var(--v-ink-soft); }
.about-facts dd { margin-top: 6px; font-size: 15px; font-weight: 500; }
.about-principles { padding: clamp(64px, 8vw, 100px) 0; background: #191d1f; color: #fff; }
.about-principles__head { margin-bottom: 38px; }
.about-principles__head h2 { font-size: clamp(2.5rem, 5vw, 4.5rem); }
.about-principles__grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.about-principles article { min-height: 210px; padding: 24px; border: 1px solid rgba(255,255,255,.15); border-radius: 8px; }
.about-principles article > span { color: #f0784d; font-size: 12px; font-weight: 800; letter-spacing: .15em; }
.about-principles h3 { margin-top: 30px; font-size: 24px; text-transform: uppercase; }
.about-principles article p { margin-top: 10px; color: rgba(255,255,255,.66); font-size: 13px; }
.about-next { background: var(--v-bg-soft); }
.about-next__inner { display: flex; align-items: center; justify-content: space-between; gap: 30px; }
.about-next__inner > div:last-child { display: grid; justify-items: start; gap: 14px; }
.about-next__contact { color: var(--v-ink-soft); font-size: 13px; }
.about-next__contact:hover { color: var(--v-green); }
@media (max-width: 720px) {
  .about-factory__inner, .about-craft__inner, .about-testing__inner { grid-template-columns: 1fr; gap: 28px; }
  .about-factory__figure img, .about-craft__figure img { height: 300px; }
  .about-testing__figure img { height: 380px; }
  .about-craft__badges, .about-testing__badges { grid-template-columns: 1fr; }
  .about-intro { grid-template-columns: 1fr; gap: 24px; }
  .about-facts__grid { grid-template-columns: 1fr; }
  .about-principles__grid { grid-template-columns: 1fr; }
  .about-principles article { min-height: 175px; }
  .about-principles h3 { margin-top: 22px; }
  .about-next__inner { align-items: flex-start; flex-direction: column; }
}
</style>
