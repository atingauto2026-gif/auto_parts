<script setup lang="ts">
import { LOCALES, type Locale } from '~/i18n/messages'

const { locale, setLocale } = useI18n()

const open = ref(false)
const root = ref<HTMLElement | null>(null)

const current = computed(() => LOCALES.find((l) => l.code === locale.value) ?? LOCALES[0])

function choose(code: Locale) {
  setLocale(code)
  open.value = false
}

function onDocClick(e: MouseEvent) {
  if (!open.value) return
  if (root.value && !root.value.contains(e.target as Node)) open.value = false
}
function onKey(e: KeyboardEvent) {
  if (e.key === 'Escape') open.value = false
}

onMounted(() => {
  document.addEventListener('click', onDocClick)
  document.addEventListener('keydown', onKey)
  // keep <html lang> in sync on hydration and later navigations
  document.documentElement.lang = locale.value
})
onBeforeUnmount(() => {
  document.removeEventListener('click', onDocClick)
  document.removeEventListener('keydown', onKey)
})
</script>

<template>
  <div ref="root" class="lang-switch">
    <button
      type="button"
      class="lang-switch__trigger"
      :aria-expanded="open"
      aria-haspopup="listbox"
      :aria-label="`Language: ${current.label}`"
      @click="open = !open"
    >
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="12" r="9"></circle>
        <path d="M3 12h18"></path>
        <path d="M12 3a15 15 0 0 1 0 18"></path>
        <path d="M12 3a15 15 0 0 0 0 18"></path>
      </svg>
      <span class="lang-switch__code">{{ current.short }}</span>
      <svg class="lang-switch__chev" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M6 9l6 6 6-6"></path>
      </svg>
    </button>

    <Transition name="lang-pop">
      <ul v-if="open" class="lang-switch__menu" role="listbox">
        <li v-for="l in LOCALES" :key="l.code">
          <button
            type="button"
            role="option"
            :aria-selected="l.code === locale"
            class="lang-switch__option"
            :class="{ 'is-active': l.code === locale }"
            @click="choose(l.code)"
          >
            <span class="lang-switch__opt-short">{{ l.short }}</span>
            <span>{{ l.label }}</span>
            <svg v-if="l.code === locale" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M20 6L9 17l-5-5"></path>
            </svg>
          </button>
        </li>
      </ul>
    </Transition>
  </div>
</template>

<style scoped>
.lang-switch { position: relative; }
.lang-switch__trigger {
  display: inline-flex; align-items: center; gap: 5px;
  height: 34px; padding: 0 9px;
  border: 1px solid rgba(17,17,16,.18); border-radius: 4px;
  background: transparent; color: inherit; cursor: pointer;
  font-size: 12px; font-weight: 700; letter-spacing: .04em;
  transition: border-color .2s, background .2s;
}
.lang-switch__trigger:hover { border-color: rgba(17,17,16,.4); background: rgba(17,17,16,.04); }
.lang-switch__code { min-width: 20px; }
.lang-switch__chev { opacity: .6; }
.lang-switch__menu {
  position: absolute; top: calc(100% + 8px); right: 0; z-index: 60;
  min-width: 172px; margin: 0; padding: 6px; list-style: none;
  border: 1px solid rgba(17,17,16,.14); border-radius: 8px;
  background: #fff; box-shadow: 0 12px 34px rgba(0,0,0,.16);
  color: #17212a;
}
.lang-switch__option {
  display: flex; align-items: center; gap: 10px; width: 100%;
  padding: 9px 10px; border: 0; border-radius: 5px;
  background: transparent; color: inherit; cursor: pointer;
  font-size: 13px; text-align: left;
}
.lang-switch__option:hover { background: #f1f3f4; }
.lang-switch__option.is-active { color: #d97732; font-weight: 700; }
.lang-switch__opt-short {
  display: inline-grid; place-items: center; width: 26px; height: 22px;
  border-radius: 4px; background: #eef0f1; font-size: 10px; font-weight: 800; letter-spacing: .04em;
}
.lang-switch__option.is-active .lang-switch__opt-short { background: #d97732; color: #fff; }
.lang-switch__option > svg { margin-left: auto; }
.lang-pop-enter-active, .lang-pop-leave-active { transition: opacity .16s, transform .16s; }
.lang-pop-enter-from, .lang-pop-leave-to { opacity: 0; transform: translateY(-4px); }

/* dark header variant */
:global([data-theme='dark']) .lang-switch__menu { background: #24313a; color: #f0f3f4; border-color: rgba(255,255,255,.16); }
:global([data-theme='dark']) .lang-switch__option:hover { background: rgba(255,255,255,.07); }
:global([data-theme='dark']) .lang-switch__opt-short { background: rgba(255,255,255,.1); }
:global([data-theme='dark']) .lang-switch__trigger { border-color: rgba(255,255,255,.22); }
:global([data-theme='dark']) .lang-switch__trigger:hover { border-color: rgba(255,255,255,.5); background: rgba(255,255,255,.06); }
</style>
