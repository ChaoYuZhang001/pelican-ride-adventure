// Sealed routes and a tiny, data-only alphabet for community courses.
export const missions = [
  {
    title: '寄往灯塔的信',
    person: '灯塔爷爷',
    parcel: '防水信封',
    mass: 1,
    mark: 'envelope-fill',
    theme: 0,
    intro: '昨晚浪头打翻了邮船，灯塔也熄了！皮可，把这张点灯图送过来吧。小心桥头那只抢信的巨蟹。',
    goal: '拾水滴，按 E 或点水滴键喷水，击中巨蟹 3 次。',
    end: '信纸上画着一朵樱花。灯亮了，远处的樱花邮局也闪了一下。',
    boss: 'crabKing',
    route: ['beach', 'fountain', 'crab*', 'surf', 'flag', 'short*', 'wind*', 'battle'],
  },
  {
    title: '樱花镇的八音盒',
    person: '小樱',
    parcel: '八音盒',
    mass: 2,
    mark: 'music-note-beamed',
    theme: 1,
    intro: '我的八音盒唱不出最后一个音。爷爷说只有森林里的蘑菇能帮忙，请带它穿过樱花溪！',
    goal: '越过屋顶，在空中再点跳跃可翻转，安全落地加分。',
    end: '盒子里弹出一粒发光的种子，它想回到萤火森林。',
    route: ['beach', 'roof', 'jelly', 'crab*', 'flag', 'roof', 'long*', 'pair*', 'finish'],
  },
  {
    title: '一粒会发光的种子',
    person: '苔苔园丁',
    parcel: '萤火种子',
    mass: 1,
    mark: 'flower1',
    theme: 2,
    intro: '快把小家伙送回家。红蘑菇会把你弹起来，跟着发光的鱼群，树林深处有条近路。',
    goal: '利用蘑菇弹跳，穿过金色星环收集隐藏印章。',
    end: '种子开花了！花心藏着一枚小小的指南针，指向雪岭。',
    route: ['beach', 'bounce*', 'pair', 'updraft*', 'flag', 'long', 'bounce*', 'jelly', 'finish'],
  },
  {
    title: '送往北方的暖炉',
    person: '雪屋兄妹',
    parcel: '铜暖炉',
    mass: 3,
    mark: 'snow2',
    theme: 3,
    intro: '山顶的雪下了一整夜，屋里的火快灭了。暖炉有点重，下坡收一收速度，飞越冰谷时记得长按。',
    goal: '重物会缩短滑翔，接近断桥边缘再起跳。',
    end: '暖炉升起白烟，吹散了海港的浓雾。水面上有个大影子！',
    route: ['bank', 'long*', 'step', 'bounce', 'flag', 'bank', 'step*', 'wind*', 'finish'],
  },
  {
    title: '霓虹港的紧急电报',
    person: '港口站长',
    parcel: '备用电池',
    mass: 2,
    mark: 'lightning-charge-fill',
    theme: 4,
    intro: '风暴章鱼吞掉了云上邮路的坐标！把电池送到港口，接住它吐出的三颗光珠。',
    goal: '跳过怪物，收集风暴光珠。按住跳跃能飞得更远。',
    end: '三颗光珠在空中连成航线。皮可发现还有一封信，收件地址竟在云层之上。',
    route: ['beach', 'pair*', 'wind', 'long', 'flag', 'jelly', 'step*', 'updraft*', 'flag', 'storm'],
  },
  {
    title: '云端最后一封信',
    person: '风铃邮局',
    parcel: '飞行执照',
    mass: 1,
    mark: 'cloud-fill',
    theme: 5,
    intro: '皮可，这封信是写给你的。顺着上升气流飞来，给守门的风暴巨鸟洗个澡，就能推开云门。',
    goal: '借助云朵和风柱前进，喷水驱散巨鸟身上的乌云。',
    end: '「致勇敢的皮可，你早已是最棒的海岛邮差。」风铃响了六声，群岛的信箱又一次开门了。',
    boss: 'gale',
    route: ['beach', 'bounce*', 'updraft', 'fountain', 'flag', 'pair*', 'bounce*', 'battle'],
  },
]
export const scenery = ['晴帆海岸', '樱花水镇', '萤火森林', '极光雪岭', '霓虹港湾', '云端驿站']
export const themeColor = ['#087db1', '#cb426d', '#168062', '#3f58b2', '#7635b9', '#008fa9']
export const blocks = [
  ['crab', '螃蟹', 'bug-fill'],
  ['short', '断桥', 'arrow-up-right'],
  ['wind', '风柱', 'wind'],
  ['bank', '坡道', 'lightning-charge-fill'],
  ['jelly', '水母', 'umbrella-fill'],
  ['pair', '双蟹', 'bug-fill'],
  ['long', '长桥', 'arrow-up-right'],
  ['step', '双跳', 'chevron-double-up'],
  ['updraft', '峡谷', 'wind'],
  ['bounce', '蘑菇', 'arrow-up-circle-fill'],
  ['roof', '屋顶', 'house-fill'],
  ['surf', '浪花', 'water'],
]
export const motifs = [
  '起风了',
  '珊瑚快线',
  '灯塔之约',
  '勇气试炼',
  '夏日来信',
  '冲刺派对',
  '寻星记',
  '白日梦',
  '风之回廊',
  '海盐汽水',
  '追光者',
  '晚霞漫游',
]
export const alphabet = 'abcdefghijkl'
export const workshopCode = (theme, parts) => String(theme) + parts.map((p) => alphabet[p]).join('')
export const safeCourse = (code) => typeof code === 'string' && /^[0-5][a-l]{4,12}$/.test(code)
export const partList = (code) => [...code.slice(1)].map((c) => alphabet.indexOf(c))
export const courseName = (code, tag = 0) => scenery[+code[0]] + ' · ' + (motifs[tag] || motifs[0])
export function workshop(code) {
  if (!safeCourse(code)) throw Error('route')
  const route = partList(code).map((n) => blocks[n][0])
  const stars = route
    .map((s, i) => (s === 'bank' || s === 'surf' || s === 'roof' ? null : i))
    .filter((i) => i !== null)
  for (const i of new Set([stars[0], stars[Math.floor(stars.length / 2)], stars[stars.length - 1]]))
    if (i != null) route[i] += '*'
  route.splice(Math.ceil(route.length / 2), 0, 'flag')
  return { theme: +code[0], route: ['beach', ...route, 'finish'], code, author: true, mass: 0 }
}
export const postRanks = [
  '见习邮差',
  '海风信使',
  '银翼快递员',
  '航线队长',
  '金羽邮差',
  '云端领航员',
  '群岛邮政长',
]
export const starsOf = (mask) => Number(!!(mask & 1)) + Number(!!(mask & 2)) + Number(!!(mask & 4))
export const levelOf = (log) => log.filter((o) => o?.delivered).length
export const stampCount = (log) => log.reduce((a, r) => a + Number(!!r?.stamp), 0)
export function canEnter(log, i) {
  if (i === 5) return log.slice(0, 5).filter((o) => o?.delivered).length === 5
  return i === 0 || !!log[i - 1]?.delivered
}
export function postReport(g, log) {
  const i = g.map.index,
    old = log[i] || {}
  log[i] = {
    delivered: true,
    stars: (old.stars || 0) | g.starMask,
    stamp: !!(old.stamp || g.stamp),
    score: Math.max(old.score || 0, g.points),
    ticks: Math.min(old.ticks || Infinity, g.ticks),
    tricks: Math.max(old.tricks || 0, g.tricks),
  }
  return { newRank: old.delivered ? '' : postRanks[levelOf(log)], firstStamp: g.stamp && !old.stamp }
}
