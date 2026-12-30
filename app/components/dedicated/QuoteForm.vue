<script setup lang="ts">
const props = defineProps<{
  product: string
  code: string
}>()

const config = useRuntimeConfig()
const { t } = useI18n()

const form = reactive({
  name: '',
  email: '',
  phone: '',
  company: '',
  country: '',
  quantity: '',
  message: '',
})

/* ---- optional Excel / CSV list (OE numbers + quantities) ---- */
const MAX_FILE_BYTES = 5 * 1024 * 1024
const ALLOWED_FILE = /\.(xlsx|xls|csv)$/i
const fileInput = ref<HTMLInputElement | null>(null)
const attachment = ref<{ name: string; size: number; type: string; data: string } | null>(null)
const fileError = ref('')

function onFileChange(event: Event) {
  fileError.value = ''
  const input = event.target as HTMLInputElement
  const chosen = input.files?.[0]
  if (!chosen) {
    attachment.value = null
    return
  }
  if (!ALLOWED_FILE.test(chosen.name)) {
    fileError.value = t('Only .xlsx, .xls or .csv files are accepted.')
    input.value = ''
    return
  }
  if (chosen.size > MAX_FILE_BYTES) {
    fileError.value = t('The file is larger than 5 MB. Email it to sales@vaktraparts.com instead.')
    input.value = ''
    return
  }
  const reader = new FileReader()
  reader.onload = () => {
    const result = String(reader.result || '')
    attachment.value = {
      name: chosen.name,
      size: chosen.size,
      type: chosen.type || 'application/octet-stream',
      data: result.includes(',') ? result.slice(result.indexOf(',') + 1) : '',
    }
  }
  reader.onerror = () => {
    fileError.value = t('The file could not be read. Please try again.')
  }
  reader.readAsDataURL(chosen)
}

function clearFile() {
  attachment.value = null
  fileError.value = ''
  if (fileInput.value) fileInput.value.value = ''
}

const sending = ref(false)
const sent = ref(false)
const error = ref('')

async function submit() {
  if (sending.value || sent.value) return
  error.value = ''
  sending.value = true

  try {
    await $fetch('/api/contact', {
      method: 'POST',
      body: {
        name: form.name,
        email: form.email,
        phone: form.phone,
        company: form.company,
        product: props.product,
        leadType: 'product_quote',
        message: [
          form.country ? `Country / target market: ${form.country}` : '',
          form.quantity ? `Quantity: ${form.quantity}` : '',
          form.message,
        ]
          .filter(Boolean)
          .join('\n'),
        ...(attachment.value ? { attachment: attachment.value } : {}),
      },
    })
    sent.value = true
    trackEvent('generate_lead', { form: 'product_quote', product: props.code })
  } catch (cause) {
    error.value = errorMessage(cause)
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <div class="dl__quote-form">
    <div v-if="sent" class="dl-form__success" role="status">
      <strong>{{ t('Thanks — your enquiry is on its way.') }}</strong>
      {{ t("We'll review your question and get back to you as soon as we can.") }}
    </div>

    <form v-else class="dl-form" @submit.prevent="submit">
      <p class="dl-form__product">
        <span>{{ t('Product') }}</span>
        <strong>{{ product }}</strong>
      </p>

      <div class="dl-form__row">
        <label>
          {{ t('Name') }}
          <input v-model.trim="form.name" type="text" name="name" autocomplete="name" required>
        </label>
        <label>
          {{ t('Email') }}
          <input v-model.trim="form.email" type="email" name="email" autocomplete="email" required>
        </label>
      </div>

      <div class="dl-form__row">
        <label>
          {{ t('Company') }}
          <input v-model.trim="form.company" type="text" name="company" autocomplete="organization">
        </label>
        <label>
          {{ t('Country / target market') }}
          <input v-model.trim="form.country" type="text" name="country" autocomplete="country-name">
        </label>
      </div>

      <div class="dl-form__row">
        <label>
          {{ t('Phone / WhatsApp') }}
          <input v-model.trim="form.phone" type="tel" name="phone" autocomplete="tel">
        </label>
        <label>
          {{ t('Quantity (pcs)') }}
          <input v-model.trim="form.quantity" type="text" name="quantity" inputmode="numeric">
        </label>
      </div>

      <label>
        {{ t('Message') }}
        <textarea
          v-model.trim="form.message"
          name="message"
          rows="4"
          :placeholder="t('OE numbers, quantities, packing or labelling requirements')"
        ></textarea>
      </label>

      <div class="dl-form__file">
        <span class="dl-form__file-label">{{ t('OE list — Excel or CSV (optional)') }}</span>
        <input
          ref="fileInput"
          type="file"
          name="attachment"
          accept=".xlsx,.xls,.csv"
          @change="onFileChange"
        >
        <p class="dl-form__file-hint">
          {{ t('Upload your OE numbers and quantities and we will quote line by line. .xlsx, .xls or .csv, max 5 MB.') }}
        </p>
        <p v-if="attachment" class="dl-form__file-chosen">
          <span>{{ attachment.name }} ({{ Math.max(1, Math.round(attachment.size / 1024)) }} KB)</span>
          <button type="button" @click="clearFile">{{ t('Remove') }}</button>
        </p>
        <p v-if="fileError" class="dl-form__file-error" role="alert">{{ fileError }}</p>
      </div>

      <p class="dl-form__privacy">
        {{ t('We use your details only to answer this enquiry. Prefer email?') }}
        <a :href="`mailto:${config.public.email}`">{{ config.public.email }}</a>
      </p>

      <button type="submit" class="dl-form__submit" :disabled="sending">
        {{ sending ? t('Sending…') : t('Request a quote') }}
      </button>

      <p v-if="error" class="dl-form__status" role="alert">{{ error }}</p>
    </form>
  </div>
</template>
