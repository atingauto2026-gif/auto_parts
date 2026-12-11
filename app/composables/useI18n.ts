/**
 * Lightweight i18n layer for VAKTRA.
 *
 * Design notes:
 * - No external dependency; works with Nuxt 4 SSR/CSR and Cloudflare Pages.
 * - Locale is persisted in a cookie (SSR-safe, so no hydration mismatch) and
 *   mirrored to localStorage for fast client reads.
 * - t(key) translates ONLY strings that exist in the message table. Product
 *   data (titles, OE numbers, specs, FAQ answers) is never a key, so it is
 *   returned verbatim — exactly what a B2B parts catalogue needs.
 * - Interpolation: t('Search: {query}', { query }) replaces {placeholders}.
 */
import { messages, LOCALES, type Locale } from '~/i18n/messages'

export type { Locale }

const COOKIE = 'vaktra-locale'
const STORAGE = 'vaktra-locale'

const isLocale = (v: unknown): v is Locale =>
  typeof v === 'string' && LOCALES.some((l) => l.code === v)

export function useI18n() {
  // useCookie is shared between server and client and avoids hydration mismatch.
  const cookie = useCookie<Locale>(COOKIE, {
    default: () => 'en',
    maxAge: 60 * 60 * 24 * 365,
    sameSite: 'lax',
    path: '/',
  })

  // A single reactive source of truth per app instance.
  const locale = useState<Locale>('vaktra-locale', () => {
    if (isLocale(cookie.value)) return cookie.value
    return 'en'
  })

  // On client mount, prefer a previously stored locale if cookie was empty.
  if (import.meta.client && !isLocale(locale.value)) {
    const stored = localStorage.getItem(STORAGE)
    if (isLocale(stored)) {
      locale.value = stored
      cookie.value = stored
    }
  }

  function setLocale(next: Locale) {
    if (!isLocale(next)) return
    locale.value = next
    cookie.value = next
    if (import.meta.client) {
      try { localStorage.setItem(STORAGE, next) } catch { /* storage disabled */ }
      if (typeof document !== 'undefined') document.documentElement.lang = next
    }
  }

  /** Translate a UI string. Unknown keys (i.e. product data) pass through. */
  function t(key: string, params?: Record<string, string | number>): string {
    let out = key
    if (locale.value !== 'en') {
      const dict = messages[locale.value as Exclude<Locale, 'en'>]
      out = dict?.[key] ?? key
    }
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        out = out.replaceAll(`{${k}}`, String(v))
      }
    }
    return out
  }

  const currentLabel = computed(
    () => LOCALES.find((l) => l.code === locale.value)?.label ?? 'English',
  )

  return { locale, setLocale, t, locales: LOCALES, currentLabel }
}
