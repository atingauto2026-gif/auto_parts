import type { H3Event } from 'h3'
import { supabaseConfig } from './supabase'

/**
 * Optional Excel / CSV attachment for a product enquiry.
 *
 * The browser sends the file as base64 inside the JSON body of /api/contact.
 * We validate it here, store it in a private Supabase Storage bucket
 * ("lead-files") and return a 30-day signed URL. The link is appended to the
 * lead message, so the sales team (and the Feishu alert) can open the file
 * without exposing the bucket publicly.
 *
 * Every failure is non-fatal for the lead itself: contact.post.ts catches it
 * and still saves the enquiry.
 */

export interface LeadAttachmentInput {
  name?: string
  type?: string
  data?: string
}

export interface LeadFile {
  name: string
  type: string
  bytes: Uint8Array
}

const BUCKET = 'lead-files'
export const MAX_LEAD_FILE_BYTES = 5 * 1024 * 1024
const ALLOWED_EXT = ['xlsx', 'xls', 'csv']
const ALLOWED_TYPES = [
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/vnd.ms-excel',
  'text/csv',
  'application/csv',
  'text/plain',
  'application/octet-stream',
]
const SIGNED_URL_SECONDS = 60 * 60 * 24 * 30

function safeName(raw: string): string {
  const base = String(raw || 'oe-list').split(/[\\/]/).pop() || 'oe-list'
  const cleaned = base.replace(/[^A-Za-z0-9._-]+/g, '_').replace(/^\.+/, '')
  return (cleaned || 'oe-list').slice(-90)
}

function decodeBase64(data: string): Uint8Array {
  const binary = atob(data)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return bytes
}

/** Returns null when no file was attached; throws 400/413 when it is invalid. */
export function parseLeadAttachment(input: LeadAttachmentInput | undefined | null): LeadFile | null {
  if (!input || typeof input !== 'object') return null
  const data = String(input.data ?? '').replace(/\s+/g, '')
  if (!data) return null

  const name = safeName(String(input.name ?? ''))
  const ext = (name.split('.').pop() || '').toLowerCase()
  if (!ALLOWED_EXT.includes(ext)) {
    throw createError({ statusCode: 400, statusMessage: 'Only .xlsx, .xls or .csv files can be attached.' })
  }

  let bytes: Uint8Array
  try {
    bytes = decodeBase64(data)
  } catch {
    throw createError({ statusCode: 400, statusMessage: 'The attached file could not be read.' })
  }
  if (!bytes.length) return null
  if (bytes.length > MAX_LEAD_FILE_BYTES) {
    throw createError({ statusCode: 413, statusMessage: 'The attached file is larger than 5 MB.' })
  }

  const declared = String(input.type ?? '').toLowerCase()
  const type = ALLOWED_TYPES.includes(declared) ? declared : 'application/octet-stream'
  return { name, type, bytes }
}

function authHeaders(key: string, extra: Record<string, string> = {}): Record<string, string> {
  return { apikey: key, Authorization: `Bearer ${key}`, ...extra }
}

async function ensureBucket(url: string, key: string): Promise<void> {
  await fetch(`${url}/storage/v1/bucket`, {
    method: 'POST',
    headers: authHeaders(key, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({
      id: BUCKET,
      name: BUCKET,
      public: false,
      file_size_limit: MAX_LEAD_FILE_BYTES,
      allowed_mime_types: ALLOWED_TYPES,
    }),
  }).catch(() => undefined)
}

/** Uploads the file and returns a signed URL (30 days). Throws on failure. */
export async function uploadLeadFile(event: H3Event, file: LeadFile): Promise<string> {
  const { url, key } = supabaseConfig(event)
  const day = new Date().toISOString().slice(0, 10)
  const unique = typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
  const objectPath = `${day}/${unique}-${file.name}`
  const uploadUrl = `${url}/storage/v1/object/${BUCKET}/${objectPath}`

  const put = () => fetch(uploadUrl, {
    method: 'POST',
    headers: authHeaders(key, { 'Content-Type': file.type, 'x-upsert': 'false' }),
    body: file.bytes as unknown as BodyInit,
  })

  let response = await put()
  if (!response.ok) {
    // The bucket may not exist yet on a fresh project: create it once, retry.
    await ensureBucket(url, key)
    response = await put()
  }
  if (!response.ok) {
    const detail = await response.text().catch(() => '')
    throw new Error(`lead file upload failed (${response.status}) ${detail.slice(0, 200)}`)
  }

  const sign = await fetch(`${url}/storage/v1/object/sign/${BUCKET}/${objectPath}`, {
    method: 'POST',
    headers: authHeaders(key, { 'Content-Type': 'application/json' }),
    body: JSON.stringify({ expiresIn: SIGNED_URL_SECONDS }),
  }).catch(() => null)

  if (sign && sign.ok) {
    const body = await sign.json().catch(() => null) as { signedURL?: string } | null
    if (body?.signedURL) {
      const signed = body.signedURL.startsWith('http') ? body.signedURL : `${url}/storage/v1${body.signedURL}`
      return signed
    }
  }
  // No signed URL: return the private object URL so the failure is visible.
  return uploadUrl
}
