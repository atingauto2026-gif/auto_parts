# VAKTRA

Nuxt 4 + Vue 3 storefront with a Supabase PostgreSQL backend.

## Supabase backend setup

The Shopify backend has been replaced with Supabase Postgres. Product/category reads and enquiry submissions are served by Nuxt Nitro routes and the Supabase REST Data API. The storefront is a catalogue and quote-request experience; cart and checkout UI are disabled.

### Required server-only environment variables

Set these in local `.env` and Cloudflare Pages **Secrets** (not public build variables):

```dotenv
SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
SUPABASE_SECRET_KEY=sb_secret_...
```

For legacy projects, `SUPABASE_SERVICE_ROLE_KEY` is accepted as a fallback. Never use a secret/service-role key in `NUXT_PUBLIC_*`, client code, source control, or browser-exposed variables.

Project ref: `npxpxlosubxgkgsbyfnv`.

### Database

The migration `replace_shopify_with_supabase_storefront` creates `categories`, `products`, `product_variants`, `carts`, `cart_items` and `leads`. The public catalogue uses six specialist categories: Coolant Temperature Sensor, Thermostatic Switch, Reverse Light Switch, Solenoid Valve, Oil Pressure Sensor and Tire Pressure Sensor. Original demo products are unpublished; publish approved inventory with verified fitment data before launch.

All tables have RLS enabled and no public/anon/authenticated table grants or policies. Server routes use the private Supabase secret key. Do not expose that key to the browser.

### API compatibility

- `GET /api/products`
- `GET /api/products/:handle`
- `GET /api/categories`
- `POST /api/contact`

Legacy cart tables and API handlers remain in the database/codebase for backwards compatibility, but are not exposed in the storefront UI.

### Deploy

1. Add the two server-only variables to Cloudflare Pages project settings.
2. Deploy the `main` branch after the Supabase migration is merged.
3. Verify product/category pages, quote/contact submissions and responsive layouts on the deployed preview.
4. Publish approved product records, images, fitment references and quote details.

The Supabase database migration has already been applied to the linked project. A push to `main` triggers the GitHub Actions Cloudflare Pages deployment workflow; preview branches do not deploy to  production.

## First-party analytics (page views + leads)

The site now records page views and successful enquiries in Supabase without
requiring a Google account. Two setup steps are needed once:

1. Run `supabase/migrations/20261201_analytics_events.sql` in the Supabase SQL
   Editor. It creates `public.analytics_events` (RLS enabled, no public grants).
2. Redeploy. The client plugin `app/plugins/analytics.client.ts` records
   `page_view` on first load and on SPA navigation; `useTrack.ts` records
   `generate_lead` from both enquiry forms through `POST /api/track`.

Useful checks:

```sql
select path, count(*) as views
from public.analytics_events
where event = 'page_view'
group by path order by views desc;

select created_at, path, props
from public.analytics_events
where event = 'generate_lead'
order by created_at desc limit 20;
```

Optional: Google Analytics / Ads. The GTM loader in
`app/plugins/gtm.client.ts` is already wired. Create a GA4 property + GTM
container, then set the Cloudflare Pages environment variable
`NUXT_PUBLIC_GTM_ID=GTM-XXXXXXX` and redeploy. Leave it unset to keep GTM off.
When both are active, GA4 handles attribution and the table above is the
first-party record.

## Edge caching of HTML

Cloudflare does not cache HTML by default. `routeRules` in `nuxt.config.ts`
adds `Cache-Control: public, max-age=60, s-maxage=3600` to all public pages,
so after the first visit `cf-cache-status` should read `HIT` and TTFB should
drop sharply. `/api/**` and `/admin/**` are explicitly `no-store`. After
deploy, verify with:

```bash
curl -sI https://vaktraparts.com/ | grep -i 'cache-control\|cf-cache-status'
```

First request may still show `DYNAMIC`; the second request from the same
region should show `HIT`. Catalogue edits in Supabase can take up to the
edge TTL (1 hour) to appear; purge the Cloudflare cache for an immediate
update.
 
