/**
 * First-party page analytics. Runs in the browser only and writes page views
 * to our own Supabase table through /api/track. GTM (if configured) keeps
 * handling its own page_view events, so this plugin uses the local-only sink
 * to avoid double counting in GA4.
 */
export default defineNuxtPlugin(() => {
  const route = useRoute()
  const router = useRouter()

  const record = (path: string) => {
    trackLocalEvent('page_view', { title: document.title, path })
  }

  // Initial SSR page load. GTM's config tag handles its own page_view; this
  // call only feeds the first-party table.
  record(route.fullPath)

  // Client-side navigation (Nuxt pages do not reload the document).
  router.afterEach((to) => {
    nextTick(() => record(to.fullPath))
  })
})
