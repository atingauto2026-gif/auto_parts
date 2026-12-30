export default defineNuxtConfig({
 compatibilityDate:'2025-07-15',devtools:{enabled:false},css:['~/assets/css/tokens.css','~/assets/css/base.css','~/assets/css/inner.css','~/assets/css/landing.css','~/assets/css/dedicated.css','~/assets/css/drawer.css','~/assets/css/antd-overrides.css'],
 // ---------------------------------------------------------------------------
 // Site configuration — SINGLE source of truth for company identity.
 //
 // STATUS 2026-11-22 (v2): brand = VAKTRA. Real contact details and company
 // identity are filled in. The trading company was incorporated in 2025;
 // our OWN factory has been manufacturing since 1999 (NOT a partner factory).
 //
 // Still intentionally EMPTY — do not guess, buyers verify these:
 //   - trade.paymentTerms (MOQ / lead time / Incoterms / warranty / samples are filled, 2026-12-30)
 //   - company.registrationNo, company.vatId  (from the business licence)
 //   - siteUrl, storeDomain, email: the custom domain and the domain-based
 //     email address will be supplied later. Until then the site keeps the
 //     pages.dev URL and the current Gmail address — both are real, not fake.
 //
 // legalName below is a standard Pinyin rendering — CONFIRM it matches the
 // English name on the business licence / bank account / export documents.
 //
 // Runtime override (no rebuild needed): set Cloudflare Pages env vars
 // NUXT_PUBLIC_EMAIL, NUXT_PUBLIC_PHONE, NUXT_PUBLIC_WHATSAPP,
 // NUXT_PUBLIC_COMPANY_LEGALNAME, NUXT_PUBLIC_COMPANY_ADDRESSLINE, ...
 // and redeploy. Env vars win over the values below.
 //
 // NEVER put placeholder text like "hello@example.com" in these fields.
 // Empty = the block simply does not render. Fake data = lost buyer trust.
 // ---------------------------------------------------------------------------
 runtimeConfig:{
  supabaseUrl:'',supabaseSecretKey:'',
  public:{
   siteUrl:'https://vaktraparts.com',
   storeDomain:'vaktraparts.com',whatsapp:'8618758480610',email:'sales@vaktraparts.com',phone:'+8618758480610',gtmId:'GTM-PCMWPZWL',
   company:{ // legal identity — shown on About, Imprint, footer and structured data
    legalName:'Wenzhou Hongzhen Auto Parts Co., Ltd.',
    addressLine:"Bashui Industrial Zone, Tangxia Town, Rui'an, Wenzhou, Zhejiang, P.R. China",
    registrationNo:'', // fill from business licence
    vatId:'',          // VAT / EORI when applicable
    foundedYear:'2025', // trading company incorporated in 2025
    factorySince:'1999', // our OWN factory producing since 1999 (not a partner factory)
    markets:'Europe, North America, the Middle East and Southeast Asia',
    // Real, verified third-party profiles only. Consumed by the Organization
    // JSON-LD in app/app.vue as `sameAs` (comma-separated string -> array).
    // Add more official profiles here later, separated by commas.
    sameAs:'https://www.linkedin.com/company/vaktra-auto-parts/',
   },
   trade:{ // commercial terms — shown on /trade-terms; empty = neutral wording
    // Confirmed by the owner 2026-12-30. Keep the wording in sync with the
    // translation table (scripts/gen_i18n.py) so /de /fr /it /es stay localised.
    moq:'MOQ is one carton per part number.',
    leadTime:'Lead time is about 24 days for items that are not in stock.',
    incoterms:'FOB Ningbo.',
    paymentTerms:'',
    warranty:'12-month warranty covering manufacturing defects.',
    samples:'Samples are charged, and the sample fee is deducted from your order payment.',
   },
  }
 },
 // ---------------------------------------------------------------------------
 // Edge caching for HTML. Cloudflare does not cache HTML by default; a public
 // Cache-Control with max-age > 0 is required to turn cf-cache-status from
 // DYNAMIC to HIT. max-age=60 is the browser TTL, s-maxage the edge TTL, and
 // stale-while-revalidate lets the edge serve stale HTML while refreshing.
 // API/admin responses are explicitly never cached.
 // ---------------------------------------------------------------------------
 routeRules:{
  '/': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/products': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/products/**': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/about': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/contact': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/support': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/trade-terms': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/legal/**': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/oe': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/oe/**': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  // Localised OE pages use prefixed routes and did not match the rules above.
  '/de/oe': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/de/oe/**': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/fr/oe': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/fr/oe/**': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/it/oe': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/it/oe/**': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/es/oe': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/es/oe/**': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/sitemap.xml': { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=3600, stale-while-revalidate=86400' } },
  '/api/**': { headers: { 'Cache-Control': 'no-store' } },
  '/admin/**': { headers: { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow' } },
 },
 app:{head:{htmlAttrs:{lang:'en'},titleTemplate:'%s | VAKTRA',meta:[{charset:'utf-8'},{name:'viewport',content:'width=device-width, initial-scale=1'},{name:'theme-color',content:'#f5f4f0'},{property:'og:site_name',content:'VAKTRA'}],link:[{rel:'preconnect',href:'https://fonts.googleapis.com'},{rel:'preconnect',href:'https://fonts.gstatic.com',crossorigin:'anonymous'},{rel:'stylesheet',href:'https://fonts.googleapis.com/css2?family=Barlow:wght@400;500;600;700;800&family=Barlow+Condensed:wght@500;600;700;800&display=swap'}],script:[{innerHTML:`(function(){var r=document.documentElement;r.classList.add('js');try{var s=localStorage.getItem('roadready-theme');var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d){r.setAttribute('data-theme','dark');}}catch(e){}})();`,tagPriority:'critical'}]}},nitro:{compressPublicAssets:true},typescript:{strict:true,typeCheck:false}
})
