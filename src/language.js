import { locale, localeKey, localeNames, resolveLocale, useLocale, tr } from './i18n.js'
import en from './locales/en.json'
import ja from './locales/ja.json'
import ko from './locales/ko.json'
import tw from './locales/zh-TW.json'

const dictionary = { en, ja, ko, 'zh-TW': tw }
const $ = (id) => document.getElementById(id)
const auto = () =>
  resolveLocale(navigator.languages?.length ? navigator.languages : [navigator.language])
const query = new URL(location.href).searchParams.get('lang')
let saved = ''
try {
  saved = localStorage.getItem(localeKey) || ''
} catch {}
let choice = resolveLocale([query], null) || (Object.hasOwn(localeNames, saved) ? saved : 'auto')
const logo = {
  'zh-CN': ['鹈鹕骑行', '大冒险'],
  'zh-TW': ['鵜鶘騎行', '大冒險'],
  en: ['PELICAN RIDE', 'ADVENTURE'],
  ja: ['ペリカンの', '自転車大冒険'],
  ko: ['펠리컨 자전거', '대모험'],
}
const short = { 'zh-CN': '简', 'zh-TW': '繁', en: 'EN', ja: '日', ko: '한' }
// Take the original static text once, before profile names or game data exist.
// Nothing in a player name, a room code, or a generated result is translated here.
const staticNodes = []
const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
while (walker.nextNode()) {
  const n = walker.currentNode
  if (!n.parentElement.closest('script,style,noscript,.logo,.entry #post') && Object.hasOwn(en, n.data))
    staticNodes.push([n, n.data])
}
const attributes = []
for (const e of document.querySelectorAll('[title],[aria-label],meta[name="description"]')) {
  for (const name of ['title', 'aria-label', 'content']) {
    const key = e.getAttribute(name)
    if (key && Object.hasOwn(en, key)) attributes.push([e, name, key])
  }
}
const release = document.title.match(/\d+\.\d+\.\d+$/)?.[0] || ''
function apply() {
  useLocale(choice === 'auto' ? auto() : choice, dictionary)
  document.documentElement.lang = locale
  document.title =
    tr('鹈鹕骑行大冒险') + (locale.startsWith('zh') ? ' · Pelican Ride Adventure' : '') + ' ' + release
  for (const [node, key] of staticNodes) node.data = tr(key)
  for (const [node, name, key] of attributes) node.setAttribute(name, tr(key))
  for (const [index, el] of [...document.querySelectorAll('.logo .text')].entries()) {
    el.replaceChildren(
      ...[...logo[locale][index]].map((letter) => {
        const b = document.createElement('b')
        b.textContent = letter === ' ' ? '\u00a0' : letter
        return b
      }),
    )
  }
  $('language').title = tr('语言') + ' · ' + localeNames[locale]
  $('language').setAttribute('aria-label', tr('选择语言') + ' · ' + localeNames[locale])
  $('langBadge').textContent = short[locale]
}
apply()
export function languageMenu(panel) {
  const options = ['auto', ...Object.keys(localeNames)]
  const item = (key) => {
    const selected = choice === key,
      system = key === 'auto'
    return (
      '<button class="langRow" lang="' +
      (system ? locale : key) +
      '" data-a="lang-' +
      key +
      '" aria-pressed="' +
      selected +
      '">' +
      '<span class="langMark">' +
      (system ? '<i class="i-globe2"></i>' : short[key]) +
      '</span>' +
      '<strong>' +
      (system ? tr('跟随浏览器') : localeNames[key]) +
      '</strong>' +
      (system ? '<small lang="' + auto() + '">' + localeNames[auto()] + '</small>' : '') +
      '<i class="' +
      (selected ? 'i-check-circle-fill' : 'i-chevron-right') +
      '"></i></button>'
    )
  }
  panel(
    'language',
    tr('选择语言'),
    'LANGUAGE',
    '<div class="langList">' +
      options.map(item).join('') +
      '</div><p class="leagueNote">' +
      tr('当前仅在此设备记住选择。') +
      '</p>',
  )
}
export function selectLocale(key) {
  if (key !== 'auto' && !Object.hasOwn(localeNames, key)) return false
  choice = key
  apply()
  try {
    const url = new URL(location.href)
    if (url.searchParams.has('lang')) {
      url.searchParams.delete('lang')
      history.replaceState(history.state, '', url.href)
    }
  } catch {}
  try {
    if (choice === 'auto') localStorage.removeItem(localeKey)
    else localStorage.setItem(localeKey, choice)
    return true
  } catch {
    return false
  }
}
