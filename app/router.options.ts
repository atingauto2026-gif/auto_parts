import type { RouterConfig } from 'nuxt/schema'

// Languages that get a URL prefix. English stays prefix-free (default locale).
const PREFIX_LOCALES = ['de', 'fr', 'it', 'es'] as const

/**
 * Generate a prefixed route for every public page so each language has a real,
 * indexable URL. All locales reuse the SAME page component — only the UI copy
 * changes (via useI18n, which reads the locale from the URL). Product data,
 * OE numbers and specs stay identical across languages by design.
 */
export default <RouterConfig>{
  routes: (_routes) => {
    const localized: Array<Record<string, unknown>> = []

    for (const route of _routes as Array<Record<string, any>>) {
      const path = String(route.path ?? '')

      // Admin and internal/catch-all routes are not localized.
      if (path.startsWith('/admin') || path.includes(':pathMatch')) continue

      for (const loc of PREFIX_LOCALES) {
        const newPath = path === '/' ? `/${loc}` : `/${loc}${path}`
        localized.push({
          ...route,
          path: newPath,
          name: `${String(route.name ?? 'page')}___${loc}`,
          meta: { ...(route.meta ?? {}), locale: loc },
          // Keep nested children as-is; their relative paths inherit the prefix.
          // Use an EMPTY ARRAY (not undefined) — vue-router iterates record.alias,
          // and a non-array/undefined value throws "aliases is not iterable".
          alias: [],
        })
      }
    }

    return [..._routes, ...localized] as any
  },
}
