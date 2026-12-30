/**
 * OE reference pages get their technical specifications from the free-text
 * `description` field ("thread M24 x 1.5; connector two-wire; housing steel;
 * operating voltage 12 V / 24 V"). Those lines are English by construction.
 * This helper splits a line into its label and value and runs both through
 * the translation table, so a German OE page shows "Gewinde: M24 x 1.5"
 * instead of the raw English fragment. Unknown values fall through unchanged.
 */
export function useSpecText() {
  const { t } = useI18n()

  function normalizeValue(raw: string): string {
    return raw
      .replace(/\s+/g, ' ')
      .replace(/\bdeg C\b/gi, '°C')
      .replace(/\+\s*\/\s*-/g, '±')
      .replace(/\s+°C/g, ' °C')
      .trim()
  }

  function localizeSpecValue(raw: string): string {
    const value = normalizeValue(raw)
    const byOe = /\s*\(by OE number\)$|\s+by OE number$/i.test(value)
    const core = value.replace(/\s*\(by OE number\)$|\s+by OE number$/i, '').trim()
    const translated = t(core)
    return byOe ? `${translated} ${t('(by OE number)')}` : translated
  }

  function localizeSpecLine(line: string): string {
    const s = String(line || '').trim()
    if (!s) return ''
    const out = (label: string, value: string) => `${t(label)}: ${localizeSpecValue(value)}`
    let m: RegExpMatchArray | null
    if ((m = s.match(/^thread\s+(.+)$/i))) return out('Thread spec', m[1])
    if ((m = s.match(/^connector\s+(.+)$/i))) return out('Connector', m[1])
    if ((m = s.match(/^housing(?:\s+material)?\s+(.+)$/i))) return out('Housing material', m[1])
    if ((m = s.match(/^operating voltage\s+(.+)$/i))) return out('Operating voltage', m[1])
    if ((m = s.match(/^contact(?:\s+type)?\s+(.+)$/i))) return out('Contact type', m[1])
    if ((m = s.match(/^switching pressure\s+(.+)$/i))) return out('Switching pressure', m[1])
    if ((m = s.match(/^(?:typical\s+)?switch points?\s+(.+)$/i))) return out('Switch point(s)', m[1])
    if ((m = s.match(/^(NO|NC)\s+points?\s+(.+)$/i))) return out('Switch point(s)', `${m[1].toUpperCase()} ${m[2]}`)
    if (/^mechanical plunger\s*\/\s*pushrod switch$/i.test(s)) return out('Switch type', 'mechanical plunger / pushrod')
    return t(normalizeValue(s))
  }

  return { localizeSpecLine, localizeSpecValue }
}
