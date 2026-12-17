// Language-neutral modules also run in the Worker, which never loads UI dictionaries.
export const localeNames = {
  'zh-CN': '简体中文',
  'zh-TW': '繁體中文',
  en: 'English',
  ja: '日本語',
  ko: '한국어',
}
export const localeKey = 'pelican.locale'
export function resolveLocale(candidates, fallback = 'en') {
  for (const tag of candidates) {
    if (typeof tag !== 'string') continue
    const [language, ...parts] = tag.replaceAll('_', '-').trim().toLowerCase().split('-')
    if (language === 'zh') {
      if (parts.includes('hans')) return 'zh-CN'
      return parts.some((p) => ['hant', 'hk', 'mo', 'tw'].includes(p)) ? 'zh-TW' : 'zh-CN'
    }
    if (['en', 'ja', 'ko'].includes(language)) return language
  }
  return fallback
}
export let locale = 'zh-CN'
const simplified = { 关闭效果: '关闭' }
let messages = simplified
const refreshers = []
export function tr(source, values) {
  const entry = Object.hasOwn(messages, source) ? messages[source] : source
  const text = typeof entry === 'string' ? entry : Number(values?.n) === 1 ? entry.one : entry.other
  return values ? text.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match) : text
}
// Arrays of courses and items are also read by the simulation. Preserve their
// identity and numeric IDs while refreshing only the display data.
export function localized(build) {
  const data = build()
  refreshers.push(() => Object.assign(data, build()))
  return data
}
export function useLocale(tag, catalog) {
  if (!Object.hasOwn(localeNames, tag)) return
  locale = tag
  messages = catalog[tag] || simplified
  for (const refresh of refreshers) refresh()
}
