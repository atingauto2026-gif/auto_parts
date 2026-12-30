import { db } from '../utils/supabase'
import { sendEnquiryReceipt } from '../utils/enquiryReceipt'
import { parseLeadAttachment, uploadLeadFile, type LeadAttachmentInput } from '../utils/leadFile'

interface Body {
  name?: string
  email?: string
  phone?: string
  company?: string
  product?: string
  message?: string
  leadType?: 'home_demo' | 'contact_page' | 'product_quote'
  attachment?: LeadAttachmentInput
}

export default defineEventHandler(async (event) => {
  const body = await readBody<Body>(event)
  const name = String(body?.name ?? '').trim()
  const email = String(body?.email ?? '').trim().toLowerCase()
  const message = String(body?.message ?? '').trim()
  const leadType = body?.leadType ?? 'contact_page'
  const phone = String(body?.phone ?? '').trim()
  const company = String(body?.company ?? '').trim()
  const product = String(body?.product ?? '').trim()

  if (!name || !email || !message) throw createError({ statusCode: 400, statusMessage: 'Name, email and message are required.' })
  if (name.length > 160 || email.length > 254 || message.length > 10000 || phone.length > 40 || company.length > 200 || product.length > 300) {
    throw createError({ statusCode: 400, statusMessage: 'One or more fields exceed the allowed length.' })
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw createError({ statusCode: 400, statusMessage: 'Please enter a valid email address.' })
  if (!['home_demo', 'contact_page', 'product_quote'].includes(leadType)) throw createError({ statusCode: 400, statusMessage: 'Invalid enquiry type.' })

  // Optional Excel / CSV list attached from the product quote form. The lead
  // must be saved even if storage is unavailable, so a failed upload only
  // adds a note to the message.
  const attachment = parseLeadAttachment(body?.attachment)
  let note = ''
  if (attachment) {
    const sizeKb = Math.max(1, Math.round(attachment.bytes.length / 1024))
    try {
      const link = await uploadLeadFile(event, attachment)
      note = `\n\nAttachment: ${attachment.name} (${sizeKb} KB)\n${link}\n(link valid for 30 days)`
    } catch (cause) {
      console.error('[contact] attachment upload failed:', cause)
      note = `\n\nAttachment: ${attachment.name} (${sizeKb} KB) — upload failed. Ask the buyer to email the file.`
    }
  }
  const fullMessage = `${message}${note}`.slice(0, 12000)

  // Persist first. A receipt-provider failure must never result in a lost lead.
  await db(event, 'leads', {
    method: 'POST',
    body: { name, email, phone: phone || null, company: company || null, product: product || null, message: fullMessage, lead_type: leadType, source_url: getRequestURL(event).origin },
    prefer: 'return=minimal',
  })

  const config = useRuntimeConfig(event)
  const receiptSent = await sendEnquiryReceipt(event, {
    name,
    email,
    product,
    message: fullMessage,
    siteUrl: String(config.public.siteUrl || ''),
    salesEmail: String(config.public.email || ''),
    whatsapp: String(config.public.whatsapp || ''),
  })

  return { ok: true, receiptSent }
})
