/**
 * Google Tag Manager loader (client only).
 *
 * - Injects the gtm.js script via useHead once a container id is configured
 *   (NUXT_PUBLIC_GTM_ID). An empty id disables everything, so the same build
 *   works with tracking on or off.
 * - GA4's config tag sends the automatic page_view for the initial load; this
 *   plugin only pushes page_view on subsequent SPA navigations to avoid
 *   double counting.
 */
export default defineNuxtPlugin(() => {
  const gtmId = useRuntimeConfig().public.gtmId
  if (!gtmId) return

  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' })

  useHead({
    script: [
      {
        src: `https://www.googletagmanager.com/gtm.js?id=${gtmId}`,
        async: true,
        // Load after first paint — analytics must not delay LCP.
        tagPriority: 'low',
      },
    ],
  })

  const router = useRouter()
  let initialNavigation = true

  router.afterEach((to) => {
    if (initialNavigation) {
      initialNavigation = false
      return
    }
    trackEvent('page_view', {
      page_path: to.fullPath,
      page_title: document.title,
      page_location: window.location.origin + to.fullPath,
    })
  })

  // Track clicks on any mailto: link (email_click) via a single delegated
  // listener, so current and future email links are covered without per-link
  // wiring. Fires on the capture phase so it runs even if a handler stops
  // propagation. Skips modified clicks (open-in-new-tab / new-window), which
  // do not open a mail client.
  document.addEventListener(
    'click',
    (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
      const target = event.target as Element | null
      const anchor = target?.closest?.('a[href^="mailto:"]') as HTMLAnchorElement | null
      if (!anchor) return
      const href = anchor.getAttribute('href') || ''
      trackEvent('email_click', {
        email: href.replace(/^mailto:/i, '').split('?')[0],
        page_path: window.location.pathname,
        link_text: (anchor.textContent || '').trim(),
      })
    },
    true,
  )
})
