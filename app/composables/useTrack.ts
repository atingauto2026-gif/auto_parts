declare global {
  interface Window {
    dataLayer?: Record<string, unknown>[]
  }
}

/**
 * Push an event to every configured sink:
 *  1. GTM dataLayer (if NUXT_PUBLIC_GTM_ID is set) — GA4/Ads conversions.
 *  2. Our own analytics_events table via /api/track — works with no Google
 *     account, so the site is never blind even before GTM is configured.
 *
 * Only non-PII fields are sent to the local sink: event name, path, referrer
 * and a small props object (title / product / form). Never add emails, names
 * or phone numbers here.
 */
function sendLocalEvent(event: string, params: Record<string, unknown>) {
  if (!import.meta.client) return
  try {
    const props: Record<string, string> = {}
    for (const key of ['title', 'product', 'form', 'link_text']) {
      const value = params[key]
      if (typeof value === 'string') props[key] = value.slice(0, 300)
    }
    void fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        event,
        path: window.location.pathname + window.location.search,
        referrer: document.referrer || null,
        props,
      }),
      keepalive: true,
      credentials: 'omit',
    }).catch(() => {
      // Analytics must never break a page or an enquiry.
    })
  } catch {
    // Ignore blocked fetch / privacy modes.
  }
}

/** Local-only sink. Used for page_view so GTM's own page_view is not duplicated. */
export function trackLocalEvent(event: string, params: Record<string, unknown> = {}) {
  sendLocalEvent(event, params)
}

export function trackEvent(event: string, params: Record<string, unknown> = {}) {
  if (!import.meta.client) return
  window.dataLayer = window.dataLayer || []
  window.dataLayer.push({ event, ...params })
  sendLocalEvent(event, params)
}
