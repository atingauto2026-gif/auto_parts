/**
 * i18n layer for VAKTRA — URL-driven locale.
 *
 * Design notes:
 * - Locale is derived from the URL path prefix (/de, /fr, /it, /es). English is
 *   the default with NO prefix. This gives every language a real, indexable,
 *   shareable URL — required for hreflang and search-engine discovery.
 * - No cookie/localStorage as the source of truth: the URL is. This keeps SSR
 *   and CSR identical (no hydration mismatch) and makes language shareable.
 * - t(key) translates ONLY strings that exist in the message table. Product
 *   data (titles, OE numbers, specs, FAQ answers) is never a key, so it is
 *   returned verbatim — exactly what a B2B parts catalogue needs.
 * - lp(path) prefixes an internal path with the current locale for links.
 * - Interpolation: t('Search: {query}', { query }) replaces {placeholders}.
 */
import { messages, LOCALES, type Locale } from '~/i18n/messages'
import { extraMessages as extraDeFr } from '~/i18n/messages-extra-de-fr'
import { extraMessages as extraItEs } from '~/i18n/messages-extra-it-es'

export type { Locale }

const PREFIX_TO_LOCALE: Record<string, Locale> = {
  de: 'de', fr: 'fr', it: 'it', es: 'es',
}

const isLocale = (v: unknown): v is Locale =>
  typeof v === 'string' && LOCALES.some((l) => l.code === v)

/** Read the locale from a path's first segment. Defaults to English. */
export function localeFromPath(path: string): Locale {
  const first = (path || '').split('?')[0].split('#')[0].split('/').filter(Boolean)[0] ?? ''
  return PREFIX_TO_LOCALE[first] ?? 'en'
}

/** Strip a locale prefix from a path, returning the English (canonical) path. */
export function stripLocalePrefix(path: string): string {
  const first = (path || '').split('?')[0].split('#')[0].split('/').filter(Boolean)[0] ?? ''
  if (!PREFIX_TO_LOCALE[first]) return path || '/'
  const rest = path.replace(/^\/[a-z]{2}(?=\/|$)/, '')
  return rest || '/'
}

export function useI18n() {
  const route = useRoute()

  // Single source of truth = the URL. Computed so it updates on navigation.
  const locale = computed<Locale>(() => localeFromPath(route.path))

  function t(key: string, params?: Record<string, string | number>): string {
    let out = key
    if (locale.value !== 'en') {
      const lang = locale.value as Exclude<Locale, 'en'>
      // messages.ts is generated from scripts/gen_i18n.py; messages-extra.ts holds
      // rows added later and overrides the generated table where keys collide.
      out = extraDeFr[lang]?.[key] ?? extraItEs[lang]?.[key] ?? messages[lang]?.[key] ?? key
    }
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        out = out.replaceAll(`{${k}}`, String(v))
      }
    }
    return out
  }

  /** Localize an internal path for the CURRENT locale: '/products' -> '/de/products'. */
  function lp(path: string): string {
    if (!path || locale.value === 'en') return path
    // Leave external / protocol-relative / hash-only / absolute-URL links alone.
    if (/^(https?:)?\/\//.test(path) || path.startsWith('#') || path.startsWith('mailto:') || path.startsWith('tel:')) return path
    if (path === '/') return `/${locale.value}`
    return `/${locale.value}${path.startsWith('/') ? path : `/${path}`}`
  }

  /** Localize an internal path for a specified target locale (used by switcher). */
  function lpFor(path: string, target: Locale): string {
    // Preserve query string and hash across a language switch.
    const clean = path.split('?')[0].split('#')[0]
    const suffix = path.slice(clean.length) // e.g. "?category=x#quote"
    const bare = stripLocalePrefix(clean)
    const localized = target === 'en'
      ? bare
      : (bare === '/' ? `/${target}` : `/${target}${bare}`)
    return `${localized}${suffix}`
  }

  /** Switch language: navigate to the same page under the new locale prefix. */
  function setLocale(next: Locale) {
    if (!isLocale(next) || next === locale.value) return
    const target = lpFor(route.fullPath, next)
    return navigateTo(target)
  }

  const currentLabel = computed(
    () => LOCALES.find((l) => l.code === locale.value)?.label ?? 'English',
  )

  return { locale, setLocale, t, lp, lpFor, locales: LOCALES, currentLabel }
}
