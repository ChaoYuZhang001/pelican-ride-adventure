import { tr, locale, localeNames } from './i18n.js'
import { command, note, row, read, write } from './postoffice.js'
import { harbor } from './port.js'
import { alertText } from './menus.js'
import { downloadBlob } from './cinema.js'
import { portable, restore } from './saves.js'
const slot = 'pelican.prefs.v8',
  btn = (k, ...args) => command('pref-' + k, ...args)
const stored = read(slot, {})
export const prefs = {
  quality: [0, 1, 2].includes(stored?.quality) ? stored.quality : 0,
  calm: stored?.calm ?? matchMedia('(prefers-reduced-motion:reduce)').matches,
  big: stored?.big === true,
}
export function settings({ panel, data, apply }) {
  let pending = null
  function menu() {
    panel(
      'prefs',
      tr('骑行设置'),
      'SETTINGS　/　9.1',
      '<div class="shop8">' +
        command(
          'language',
          tr('语言') + '<strong lang="' + locale + '">' + localeNames[locale] + '</strong>',
          'globe2',
          'shopRow',
        ) +
        [
          ['quality', tr('画面质量'), 'stars', [tr('自动'), tr('节能'), tr('高清')][prefs.quality]],
          ['calm', tr('减少镜头晃动'), 'bicycle', prefs.calm ? tr('开启') : tr('关闭效果')],
          ['big', tr('放大触控键'), 'controller', prefs.big ? tr('开启') : tr('关闭效果')],
        ]
          .map(([k, t, i, l]) => btn(k, t + '<strong>' + l + '</strong>', i, 'shopRow'))
          .join('') +
        '</div>' +
        note(tr('标准手柄可用左摇杆移动，A 跳跃，B 冲刺，X 互动或喷水，开始键暂停。')) +
        row(
          btn('export', tr('导出进度'), 'archive-fill'),
          btn('import', tr('导入进度'), 'box-seam-fill'),
        ) +
        note(tr('保存闯关、邮路、三份赛道草稿和家园。联网身份与排行榜记录保留在原浏览器。')) +
        row(command('more', tr('更多玩法'), 'arrow-left'), command('home', tr('主菜单'), 'house-fill')) +
        '<input id="saveFile" type="file" accept=".json,application/json" hidden>',
    )
    document.getElementById('saveFile').onchange = async (e) => {
      const file = e.target.files[0]
      if (!file) return
      try {
        if (file.size > 240000) throw Error()
        pending = portable(JSON.parse(await file.text()))
        const [ride, mail, , s] = pending.items
        panel(
          'prefsConfirm',
          tr('导入这份进度？'),
          'RESTORE',
          note(
            tr('经典关卡 ') +
              ride.records.filter(Boolean).length +
              tr(' / 5　·　邮路 ') +
              mail.filter(Boolean).length +
              ' / 6　·　' +
              tr('{n} 贝壳', { n: s.shells }),
          ) +
            note(tr('将替换当前设备的本地进度并刷新。可以先下载现有进度。')) +
            row(btn('export', tr('先备份'), 'archive-fill'), btn('back', tr('取消'), 'x-lg')) +
            btn('yes', tr('替换本机进度'), 'check-lg', 'cta'),
        )
      } catch {
        alertText(tr('无法读取，请选择由 8.x 或 9.x 导出的存档。'))
      }
    }
  }
  function choose(k) {
    if (k === 'export') {
      const backup = portable({
        format: 'pico8',
        items: [data, read('pelican.post.v5', []), read('pelican.studio.v5', []), harbor],
      })
      return downloadBlob(
        new Blob([JSON.stringify(backup)], { type: 'application/json' }),
        'Pico9-' + new Date().toISOString().slice(0, 10) + '.json',
      )
    }
    if (k === 'yes' && pending) {
      try {
        restore(localStorage, pending)
        location.reload()
      } catch {
        alertText(tr('保存失败，请先检查浏览器的本地存储空间。'))
      }
      return
    }
    if (k === 'import') return document.getElementById('saveFile').click()
    if (k === 'back') {
      pending = null
      return menu()
    }
    if (k === 'quality') prefs.quality = (prefs.quality + 1) % 3
    if (k === 'big' || k === 'calm') prefs[k] = !prefs[k]
    write(slot, prefs)
    apply()
    menu()
  }
  return { menu, choose }
}
