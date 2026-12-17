import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { randomBytes } from 'node:crypto'
import { locale, localeNames, resolveLocale, tr, useLocale } from '../src/i18n.js'
import { nameOk } from '../src/names.js'
import { directory, recommend, searchPlaces } from '../src/regions.js'
import { stages } from '../src/course.js'
import { missions } from '../src/voyage.js'
import { trackInfo, verify } from '../src/replay.js'
import { raceWeek, division } from '../src/solo.js'
import { travel } from './expedition.mjs'
import { fixture } from './d1.mjs'
import worker from '../server/worker.js'

const locales = Object.keys(localeNames)
const src = new URL('../src/', import.meta.url)
const read = (path) => readFileSync(new URL(path, src), 'utf8')
const catalog = Object.fromEntries(
  locales.slice(1).map((lang) => [lang, JSON.parse(read('locales/' + lang + '.json'))]),
)
const reset = () => useLocale('zh-CN', catalog)
const slots = (text) => (text.match(/\{\w+\}/g) || []).sort()

test('Language negotiation follows script, region and browser preference order', () => {
  for (const [tag, expected] of Object.entries({
    zh: 'zh-CN',
    'zh-Hans-HK': 'zh-CN',
    'zh-Hant-CN': 'zh-TW',
    zh_HK: 'zh-TW',
    'zh-MO': 'zh-TW',
    'zh-SG': 'zh-CN',
    'en-GB': 'en',
    'ja-JP': 'ja',
    'ko-KR': 'ko',
  })) {
    assert.equal(resolveLocale([null, tag]), expected)
  }
  assert.equal(resolveLocale(['de', 'fr', 'ko', 'ja']), 'ko')
  assert.equal(resolveLocale(['fr']), 'en')
  assert.equal(resolveLocale(['unknown'], null), null)
})
test('Catalogs cover interface strings and preserve every substitution, including plural forms', () => {
  const base = Object.keys(catalog.en).sort()
  for (const [lang, dict] of Object.entries(catalog)) {
    assert.deepEqual(Object.keys(dict).sort(), base, lang)
    for (const [key, value] of Object.entries(dict)) {
      for (const label of typeof value === 'string' ? [value] : [value.one, value.other]) {
        assert.ok(label?.trim(), lang + ' empty translation for ' + key)
        assert.deepEqual(slots(label), slots(key), lang + ' ' + key)
        assert.doesNotMatch(label, /<\/?[a-z]/i)
        if (lang === 'en') assert.doesNotMatch(label, /\p{Script=Han}/u)
      }
    }
  }
  const check = (key) => assert.ok(Object.hasOwn(catalog.en, key), 'Missing translation for ' + key)
  for (const file of readdirSync(src).filter((f) => f.endsWith('.js') && f !== 'districts.js')) {
    for (const [, key] of read(file).matchAll(/\btr\(\s*['"]([^'"]+)['"]/g)) check(key)
  }
  const page = read('game.html')
    .replace(/<noscript>.*?<\/noscript>/g, '')
    .replace(/<title>.*?<\/title>/g, '')
    .replace(/<div class="text.*?<\/div>/g, '')
  for (const [, key] of page.matchAll(/>([^<>]*\p{Script=Han}[^<>]*)</gu)) check(key)
  for (const [, key] of page.matchAll(/(?:content|title|aria-label)="([^"]*\p{Script=Han}[^"]*)"/gu))
    check(key)
})
test('Switching languages preserves game rules and replays, including on a server with no UI translations', (t) => {
  t.after(reset)
  const time = Date.parse('2026-12-14T09:00:00Z')
  const base = raceWeek(time)
  const reference = stages,
    title = stages[0].name,
    story = missions[0].title
  const run = travel(trackInfo(base.track).adventure, { gas: 0 }).run
  for (const lang of ['ja', 'ko', 'en', 'zh-TW', 'zh-CN']) {
    useLocale(lang, catalog)
    assert.equal(locale, lang)
    assert.equal(reference, stages)
    assert.equal(stages[0].name, tr(title))
    assert.equal(missions[0].title, tr(story))
    assert.deepEqual(raceWeek(time), { ...base, name: tr(base.name) })
    const replay = travel(trackInfo(base.track).adventure, { gas: 0 }).run
    assert.deepEqual(replay, run)
    assert.ok(verify(run))
    assert.equal(tr('Pico_007'), 'Pico_007')
  }
  useLocale('en', catalog)
  assert.equal(tr('{n} 人', { n: 1 }), '1 rider')
  assert.equal(tr('{n} 人', { n: 12 }), '12 riders')
  assert.equal(tr('{n} 次空翻', { n: 0 }), '0 flips')
  assert.equal(tr('{city}队', { city: 'Hangzhou' }), 'Team Hangzhou')
  assert.equal(tr('constructor'), 'constructor')
  useLocale('unavailable', catalog)
  assert.equal(locale, 'en')
})
test('City IDs, city search and on-device recommendations survive locale changes', (t) => {
  t.after(reset)
  const expected = { en: 'Hangzhou', 'zh-CN': '杭州市', 'zh-TW': '杭州市', ja: '杭州市', ko: '항저우' }
  const size = directory().cities.size
  for (const lang of locales) {
    useLocale(lang, catalog)
    const d = directory()
    assert.equal(d.cities.size, size)
    assert.equal(d.cities.get('3301').name, expected[lang])
    assert.equal(d.countries.get('JP').name, new Intl.DisplayNames([lang], { type: 'region' }).of('JP'))
    const near = recommend({ latitude: 30.27, longitude: 120.15, accuracy: 15 })
    assert.equal(near.id, '3301')
    assert.equal(near.name, expected[lang])
    for (const [word, city] of Object.entries({
      杭州: '3301',
      Hangzhou: '3301',
      항저우: '3301',
      廣州: '4401',
      台北: '7101',
      臺北: '7101',
      'Xi’an': '6101',
      東京: 'g1850147',
      Tokyo: 'g1850147',
      大阪: 'g1853909',
      京都: 'g1857910',
      横浜: 'g1848354',
      서울: 'g1835848',
      Seoul: 'g1835848',
      纽约: 'g5128581',
    })) {
      const top = searchPlaces(word)[0]
      assert.equal(top?.id, city, lang + ' ' + word)
      assert.equal(top.region, division(city).region)
    }
    if (lang === 'en')
      for (const { name, province } of d.cities.values())
        assert.doesNotMatch(name + province, /\p{Script=Han}/u)
  }
})
test(
  'International rider names pass the same checks in the game and the rankings service',
  { skip: !process.getBuiltinModule?.('node:sqlite') && 'Node 22.13+ required for built-in SQLite' },
  async (t) => {
    const names = ['江南骑手', '海風鵜鶘', 'Pico_02', 'ピーコちゃん', '자전거펠리컨']
    for (const name of names) assert.ok(nameOk(name), name)
    for (const name of ['', 'TooLongNameHere', 'Name Here', 'a<b>', '가&나', 'hello\n', null, {}])
      assert.equal(nameOk(name), false)
    const DB = await fixture()
    t.after(() => DB.close())
    const token = randomBytes(32).toString('hex')
    const post = (endpoint, data) =>
      worker.fetch(
        new Request('https://test.invalid/v2/' + endpoint, {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
          body: JSON.stringify(data),
        }),
        { DB },
      )
    const { track, week } = raceWeek()
    const run = travel(trackInfo(track).adventure, { gas: 0 }).run
    const first = await post('solo', { city: 'g1850147', name: 'ピーコ', week, paint: 0, run })
    assert.equal(first.status, 200)
    const { id } = await first.json()
    for (const name of names) {
      const res = await post('name', { name })
      assert.equal(res.status, 200)
      const row = await DB.prepare('SELECT nickname FROM riders WHERE id=?').bind(id).first()
      assert.equal(row.nickname, name)
    }
    assert.ok((await post('name', { name: '<b>' })).status >= 400)
    assert.equal((await post('delete', { id })).status, 200)
  },
)
