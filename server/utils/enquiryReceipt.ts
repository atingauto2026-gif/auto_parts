interface ReceiptInput {
  name: string
  email: string
  product: string
  message: string
  siteUrl: string
  salesEmail: string
  whatsapp: string
}

interface CloudflareEnv {
  RESEND_API_KEY?: string
  ENQUIRY_FROM_EMAIL?: string
}

function envValue(event: Parameters<typeof useRuntimeConfig>[0], name: string): string {
  const cf = (event as { context?: { cloudflare?: { env?: CloudflareEnv } } })?.context?.cloudflare?.env
  const fromCf = cf?.[name as keyof CloudflareEnv]
  if (fromCf) return String(fromCf).trim()
  return String(process.env[name] || '').trim()
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[char]!)
}

/**
 * Best-effort receipt: an email-provider outage must never lose an enquiry
 * already saved to Supabase. No API key = silently disabled.
 */
export async function sendEnquiryReceipt(event: Parameters<typeof useRuntimeConfig>[0], input: ReceiptInput): Promise<boolean> {
  const apiKey = envValue(event, 'RESEND_API_KEY')
  if (!apiKey) return false
  const from = envValue(event, 'ENQUIRY_FROM_EMAIL')
  if (!from) {
    console.warn('[enquiry-receipt] RESEND_API_KEY is set but ENQUIRY_FROM_EMAIL is missing.')
    return false
  }

  const firstName = escapeHtml(input.name.split(/\s+/)[0] || 'there')
  const product = escapeHtml(input.product || 'your requested component')
  const message = escapeHtml(input.message)
  const salesEmail = escapeHtml(input.salesEmail)
  const whatsappLink = `https://wa.me/${input.whatsapp.replace(/\D/g, '')}`
  const subject = `We received your enquiry${input.product ? ` — ${input.product}` : ''} | VAKTRA`

  const text = [
    `Hi ${input.name.split(/\s+/)[0] || 'there'},`,
    '',
    'Thank you for contacting VAKTRA. Your enquiry has been received and our team will review the application, cross-reference and availability.',
    '',
    `Requested item: ${input.product || 'Not specified'}`,
    '',
    'Your message:',
    input.message,
    '',
    'We normally reply within one business day. If your request is urgent, contact us on WhatsApp:',
    whatsappLink,
    '',
    `Email: ${input.salesEmail}`,
    '',
    'Best regards,',
    'VAKTRA Sales Team',
  ].join('\n')

  const html = `<!doctype html><html><body style="font-family:Arial,sans-serif;color:#17212a;line-height:1.6">
<div style="max-width:600px;margin:auto;padding:28px">
<p style="font-size:20px;font-weight:bold">VAKTRA</p>
<h1 style="font-size:22px">We received your enquiry</h1>
<p>Hi ${firstName},</p>
<p>Thank you for contacting VAKTRA. Your enquiry has been received and our team will review the application, cross-reference and availability.</p>
<p><strong>Requested item:</strong> ${product}</p>
<div style="padding:14px;background:#f3f4f4;border-left:3px solid #d97732"><strong>Your message</strong><br>${message.replace(/\n/g, '<br>')}</div>
<p>We normally reply within <strong>one business day</strong>. If your request is urgent:</p>
<p><a href="${whatsappLink}" style="background:#d97732;color:#fff;padding:11px 18px;text-decoration:none;display:inline-block">Contact us on WhatsApp</a></p>
<p>You can also reply directly to this email or write to <a href="mailto:${salesEmail}">${salesEmail}</a>.</p>
<p>Best regards,<br>VAKTRA Sales Team</p>
</div></body></html>`

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [input.email], reply_to: input.salesEmail, subject, text, html }),
      signal: AbortSignal.timeout(10000),
    })
    if (!response.ok) {
      console.warn('[enquiry-receipt] Resend rejected the receipt:', response.status, (await response.text()).slice(0, 500))
      return false
    }
    return true
  }
  catch (error) {
    console.warn('[enquiry-receipt] Delivery failed; enquiry remains saved:', error instanceof Error ? error.message : String(error))
    return false
  }
}
