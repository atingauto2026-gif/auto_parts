import { db } from '../utils/supabase'

interface TrackBody {
  event?: string
  path?: string
  referrer?: string | null
  props?: Record<string, unknown>
}

const ALLOWED_EVENTS = new Set(['page_view', 'generate_lead', 'view_item', 'email_click'])

/**
 * First-party analytics ingestion. Deliberately stores only non-PII fields:
 * event name, path, referrer, country (from Cloudflare), user agent and a
 * tiny props object. Never accept or store emails / names / phone numbers.
 */
export default defineEventHandler(async (event) => {
  const body = await readBody<TrackBody>(event)

  const name = String(body?.event ?? '').trim()
  if (!ALLOWED_EVENTS.has(name)) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid event.' })
  }

  const path = String(body?.path ?? '').slice(0, 500)
  if (!path.startsWith('/')) {
    throw createError({ statusCode: 400, statusMessage: 'Invalid path.' })
  }

  const rawProps = body?.props && typeof body.props === 'object' ? body.props : {}
  const props: Record<string, string> = {}
  for (const key of ['title', 'product', 'form', 'link_text']) {
    const value = (rawProps as Record<string, unknown>)[key]
    if (typeof value === 'string') props[key] = value.slice(0, 300)
  }

  const referrer = typeof body?.referrer === 'string' ? body.referrer.slice(0, 500) : null
  const country = getRequestHeader(event, 'cf-ipcountry') ?? null
  const userAgent = getRequestHeader(event, 'user-agent') ?? null

  await db(event, 'analytics_events', {
    method: 'POST',
    body: { event: name, path, referrer, country, user_agent: userAgent, props },
    prefer: 'return=minimal',
  })

  return { ok: true }
})
