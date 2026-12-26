// こよみ計算エンジン: 万歳暦(manseryeok) + 六曜 + 選日 + 干支の相性スコア
// AIを使わず、すべて規則ベースで計算する。
import { calculateSaju, getGapja, solarToLunar } from '@fullstackfamily/manseryeok'
import { setsuAt, setsuBranchOfDate, setsuOfYear } from './sekki.ts'

export const STEMS = '甲乙丙丁戊己庚辛壬癸'
export const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'
export const ROKUYO = ['大安', '赤口', '先勝', '友引', '先負', '仏滅'] as const
export type Rokuyo = (typeof ROKUYO)[number]

export type Element = '木' | '火' | '土' | '金' | '水'
const ELEMENTS: Element[] = ['木', '火', '土', '金', '水']
export const STEM_ELEMENT: Element[] = ['木', '木', '火', '火', '土', '土', '金', '金', '水', '水']
export const BRANCH_ELEMENT: Element[] = ['水', '土', '木', '木', '土', '火', '火', '土', '金', '金', '土', '水']

export const ELEMENT_LUCK: Record<Element, { color: string; colorName: string; direction: string }> = {
  木: { color: '#3f8f5a', colorName: 'グリーン', direction: '東' },
  火: { color: '#d2452f', colorName: 'レッド', direction: '南' },
  土: { color: '#c79a3b', colorName: 'イエロー', direction: '中央' },
  金: { color: '#b8b3a7', colorName: 'ホワイト', direction: '西' },
  水: { color: '#27406b', colorName: 'ネイビー', direction: '北' },
}

export type Senjitsu = '天赦日' | '一粒万倍日' | '寅の日' | '巳の日' | '己巳の日'

// 月支(節月) → 一粒万倍日となる日支
const ICHIRYU: Record<string, string> = {
  寅: '丑午', 卯: '酉寅', 辰: '子卯', 巳: '卯辰', 午: '巳午', 未: '酉午',
  申: '子未', 酉: '卯申', 戌: '午酉', 亥: '酉戌', 子: '亥子', 丑: '卯子',
}
// 季節(月支) → 天赦日となる日の干支
const TENSHA: Record<string, string> = {
  寅: '戊寅', 卯: '戊寅', 辰: '戊寅', 巳: '甲午', 午: '甲午', 未: '甲午',
  申: '戊申', 酉: '戊申', 戌: '戊申', 亥: '甲子', 子: '甲子', 丑: '甲子',
}

export type DayLuck = 'best' | 'good' | 'normal' | 'caution'

export interface DayInfo {
  year: number
  month: number
  day: number
  weekday: number
  lunar: { month: number; day: number; isLeapMonth: boolean }
  rokuyo: Rokuyo
  yearPillar: string
  /** 月の干支。節入り日は丸ごと新しい月(選日の判定と同じ規則) */
  monthPillar: string
  /** 節入りの日だけ、日本時間の節入り時刻 'HH:MM' */
  setsuTime?: string
  dayPillar: string
  senjitsu: Senjitsu[]
  luck: DayLuck
}

export function rokuyoOf(lunarMonth: number, lunarDay: number): Rokuyo {
  return ROKUYO[(lunarMonth + lunarDay) % 6]
}

/** 日付単位の月柱。節入り日は丸ごと新しい月(その日の終わりの時刻で節月を決める)。五虎遁で月干を出す */
export function monthPillarOfDay(year: number, month: number, day: number): string {
  const { monthIndex, sajuYear } = setsuAt(Date.UTC(year, month - 1, day, 23, 59) - 9 * 3600000)
  const yearStem = (((sajuYear - 4) % 10) + 10) % 10
  const monthStem = (((yearStem % 5) * 2 + 2) + monthIndex) % 10
  return STEMS[monthStem] + BRANCHES[(monthIndex + 2) % 12]
}

/** その日が節入り日なら日本時間の時刻 'HH:MM' */
export function setsuTimeOfDay(year: number, month: number, day: number): string | undefined {
  const key = year * 10000 + month * 100 + day
  const s = setsuOfYear(year).find((x) => x.jstDate === key)
  if (!s) return undefined
  const j = new Date(s.ms + 9 * 3600000)
  return `${String(j.getUTCHours()).padStart(2, '0')}:${String(j.getUTCMinutes()).padStart(2, '0')}`
}

export function getDayInfo(year: number, month: number, day: number): DayInfo {
  const r = solarToLunar(year, month, day)
  const { yearPillarHanja, dayPillarHanja } = r.gapja
  const rokuyo = rokuyoOf(r.lunar.month, r.lunar.day)
  // 選日の月は節入り日を丸ごと新しい月とする(sekki.ts)。月柱(monthPillar)も同じ規則で出す(万歳暦の値は節入り日にずれるため使わない)。
  const monthBranch = setsuBranchOfDate(year, month, day)
  const dayBranch = dayPillarHanja[1]

  const senjitsu: Senjitsu[] = []
  if (TENSHA[monthBranch] === dayPillarHanja) senjitsu.push('天赦日')
  if (ICHIRYU[monthBranch].includes(dayBranch)) senjitsu.push('一粒万倍日')
  if (dayBranch === '寅') senjitsu.push('寅の日')
  if (dayPillarHanja === '己巳') senjitsu.push('己巳の日')
  else if (dayBranch === '巳') senjitsu.push('巳の日')

  let luck: DayLuck = 'normal'
  if (senjitsu.includes('天赦日') || (senjitsu.includes('一粒万倍日') && rokuyo === '大安')) luck = 'best'
  else if (rokuyo === '大安' || senjitsu.length > 0) luck = 'good'
  else if (rokuyo === '仏滅' || rokuyo === '赤口') luck = 'caution'

  return {
    year, month, day,
    weekday: new Date(year, month - 1, day).getDay(),
    lunar: r.lunar,
    rokuyo,
    yearPillar: yearPillarHanja,
    monthPillar: monthPillarOfDay(year, month, day),
    setsuTime: setsuTimeOfDay(year, month, day),
    dayPillar: dayPillarHanja,
    senjitsu,
    luck,
  }
}

export function getMonthDays(year: number, month: number): DayInfo[] {
  const count = new Date(year, month, 0).getDate()
  return Array.from({ length: count }, (_, i) => getDayInfo(year, month, i + 1))
}

// ---- 干支(十二支)の月運スコア ----

export type Relation = '支合' | '三合' | '比和' | '冲' | '刑' | '害' | '平'

const pairIn = (pairs: number[][], a: number, b: number) =>
  pairs.some((p) => p.includes(a) && p.includes(b) && a !== b)

const LIUHE = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]]
const SANHE = [[8, 0, 4], [11, 3, 7], [2, 6, 10], [5, 9, 1]]
const HAI = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]]
const XING = [[2, 5], [5, 8], [2, 8], [1, 10], [10, 7], [1, 7], [0, 3]]
const SELF_XING = [4, 6, 9, 11]

export function branchRelation(a: number, b: number): Relation {
  if (a === b) return SELF_XING.includes(a) ? '刑' : '比和'
  if ((a + 6) % 12 === b) return '冲'
  if (pairIn(LIUHE, a, b)) return '支合'
  if (pairIn(SANHE, a, b)) return '三合'
  if (pairIn(XING, a, b)) return '刑'
  if (pairIn(HAI, a, b)) return '害'
  return '平'
}

const RELATION_SCORE: Record<Relation, number> = {
  支合: 1.5, 三合: 1.2, 比和: 0.8, 平: 0, 害: -0.7, 刑: -1.0, 冲: -1.5,
}

const generates = (a: Element, b: Element) => ELEMENTS[(ELEMENTS.indexOf(a) + 1) % 5] === b
const controls = (a: Element, b: Element) => ELEMENTS[(ELEMENTS.indexOf(a) + 2) % 5] === b

/** 月干の五行から見た「今月の注目運」 */
export type Focus = 'learn' | 'friend' | 'money' | 'work' | 'love'

function focusOf(own: Element, other: Element): Focus {
  if (generates(other, own)) return 'learn' // 生じられる: 学び・サポート
  if (other === own) return 'friend'
  if (controls(own, other)) return 'money' // 自分が剋す: 財
  if (controls(other, own)) return 'work' // 剋される: 官(仕事・責任)
  return 'love' // 自分が生じる: 表現・恋愛
}

/**
 * 支(十二支)にとっての開運日・注意日。
 * 開運日: 日支と支合/三合 かつ 吉日(最強開運日を優先)。該当がなければ条件を段階的にゆるめる。
 * 注意日: 日支と冲。
 */
export function pickDays(branch: number, days: DayInfo[]): { lucky: number[]; caution: number[] } {
  const LUCK_ORDER: Record<DayLuck, number> = { best: 0, good: 1, normal: 2, caution: 3 }
  const rel = (d: DayInfo) => branchRelation(branch, BRANCHES.indexOf(d.dayPillar[1]))
  const harmony = (d: DayInfo) => rel(d) === '支合' || rel(d) === '三合'
  const lucky_ = (d: DayInfo) => d.luck === 'best' || d.luck === 'good'
  const tiers: ((d: DayInfo) => boolean)[] = [
    (d) => harmony(d) && lucky_(d), // 相性の良い支 × 吉日
    (d) => harmony(d) && d.luck === 'normal', // 相性の良い支
    (d) => lucky_(d) && rel(d) !== '冲' && rel(d) !== '刑' && rel(d) !== '害', // 吉日(相性の悪い支を除く)
  ]
  const picked = tiers.map((fn) => days.filter(fn)).find((c) => c.length) ?? []
  const lucky = picked
    .sort((a, b) => LUCK_ORDER[a.luck] - LUCK_ORDER[b.luck] || a.day - b.day)
    .slice(0, 3)
    .map((d) => d.day)
    .sort((a, b) => a - b)
  const caution = days
    .filter((d) => branchRelation(branch, BRANCHES.indexOf(d.dayPillar[1])) === '冲')
    .sort((a, b) => LUCK_ORDER[b.luck] - LUCK_ORDER[a.luck] || a.day - b.day)
    .slice(0, 2)
    .map((d) => d.day)
    .sort((a, b) => a - b)
  return { lucky, caution }
}

export interface ZodiacMonthly {
  branch: number
  relation: Relation
  /** 同じ関係の干支どうしで文章が重ならないよう割り振る番号 */
  variant: number
  focus: Focus
  score: number
  stars: number
  rank: number
  luckyElement: Element
  luckyDays: number[]
  cautionDays: number[]
}

/** 月干・年干の五行が、自分の五行に与える加点 */
function stemBonus(stem: Element, own: Element): number {
  if (generates(stem, own)) return 0.5
  if (stem === own) return 0.3
  if (controls(own, stem)) return 0.2
  if (controls(stem, own)) return -0.5
  if (generates(own, stem)) return -0.2
  return 0
}

/** 指定月の十二支別運勢。月の干支はその月の15日(節入り後)で判定する。 */
export function getZodiacMonthly(year: number, month: number): { monthPillar: string; list: ZodiacMonthly[] } {
  const monthPillar = getGapja(year, month, 15).monthPillarHanja
  const mStem = STEM_ELEMENT[STEMS.indexOf(monthPillar[0])]
  const mBranch = BRANCHES.indexOf(monthPillar[1])
  const days = getMonthDays(year, month)
  const seed = year * 12 + month
  const groupCount: Partial<Record<Relation, number>> = {}

  const list = Array.from({ length: 12 }, (_, b) => {
    const relation = branchRelation(b, mBranch)
    const own = BRANCH_ELEMENT[b]
    let score = 3 + RELATION_SCORE[relation] + stemBonus(mStem, own)
    score +=((b * 7 + month * 3) % 12) / 100 // 同点回避の微小差
    score = Math.min(5, Math.max(1, score))
    // ラッキー五行: 自分の五行を生む五行
    const luckyElement = ELEMENTS[(ELEMENTS.indexOf(own) + 4) % 5]
    const idx = groupCount[relation] ?? 0
    groupCount[relation] = idx + 1
    const { lucky, caution } = pickDays(b, days)
    return {
      branch: b,
      relation,
      variant: seed + idx,
      focus: focusOf(own, mStem),
      score,
      stars: Math.round(score),
      rank: 0,
      luckyElement,
      luckyDays: lucky,
      cautionDays: caution,
    }
  })

  ;[...list].sort((a, b) => b.score - a.score).forEach((z, i) => (z.rank = i + 1))
  return { monthPillar, list }
}

// ---- 干支(十二支)の年運 ----

export interface ZodiacYearly {
  branch: number
  relation: Relation
  focus: Focus
  score: number
  stars: number
  rank: number
  luckyElement: Element
}

/** 指定年の十二支別運勢。月運と同じ点数の規則を年の干支(立春から)に当てはめる。 */
export function getZodiacYearly(year: number): { yearPillar: string; list: ZodiacYearly[] } {
  const yearPillar = getGapja(year, 6, 15).yearPillarHanja
  const yStem = STEM_ELEMENT[STEMS.indexOf(yearPillar[0])]
  const yBranch = BRANCHES.indexOf(yearPillar[1])

  const list = Array.from({ length: 12 }, (_, b) => {
    const relation = branchRelation(b, yBranch)
    const own = BRANCH_ELEMENT[b]
    const tieBreak = ((b * 7) % 12) / 100 // 同点回避の微小差
    const score = Math.min(5, Math.max(1, 3 + RELATION_SCORE[relation] + stemBonus(yStem, own) + tieBreak))
    return {
      branch: b,
      relation,
      focus: focusOf(own, yStem),
      score,
      stars: Math.round(score),
      rank: 0,
      luckyElement: ELEMENTS[(ELEMENTS.indexOf(own) + 4) % 5],
    }
  })

  ;[...list].sort((a, b) => b.score - a.score).forEach((z, i) => (z.rank = i + 1))
  return { yearPillar, list }
}

// ---- 十神(通変星) ----

export const TEN_GODS = ['比肩', '劫財', '食神', '傷官', '偏財', '正財', '偏官', '正官', '偏印', '印綬'] as const
export type TenGod = (typeof TEN_GODS)[number]

/** 日干から見た other(天干)の十神 */
export function tenGod(dayStem: string, other: string): TenGod {
  const a = STEMS.indexOf(dayStem)
  const b = STEMS.indexOf(other)
  const diff = (Math.floor(b / 2) - Math.floor(a / 2) + 5) % 5 // 0同 1我生 2我剋 3剋我 4生我
  const samePolarity = a % 2 === b % 2
  return TEN_GODS[diff * 2 + (samePolarity ? 0 : 1)]
}

// ---- 五行バランス・身強/身弱 ----

export function elementCounts(p: Pillars): Record<Element, number> {
  const counts: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  for (const pl of [p.year, p.month, p.day, p.hour]) {
    if (!pl) continue
    counts[STEM_ELEMENT[STEMS.indexOf(pl[0])]]++
    counts[BRANCH_ELEMENT[BRANCHES.indexOf(pl[1])]]++
  }
  return counts
}

/** 日干を助ける(同じ五行・生じる五行)字の比率で身強かを判定。月支(季節)は2倍に数える。 */
function isStrong(p: Pillars): boolean {
  const dm = p.dayMasterElement
  const supports = (e: Element) => e === dm || generates(e, dm)
  let support = 0
  let total = 0
  const add = (e: Element, w = 1) => {
    total += w
    if (supports(e)) support += w
  }
  for (const pl of [p.year, p.month, p.hour]) if (pl) add(STEM_ELEMENT[STEMS.indexOf(pl[0])])
  for (const pl of [p.year, p.day, p.hour]) if (pl) add(BRANCH_ELEMENT[BRANCHES.indexOf(pl[1])])
  add(BRANCH_ELEMENT[BRANCHES.indexOf(p.month[1])], 2)
  return support / total >= 0.45
}

// ---- 運勢別スコア ----

export const CATEGORIES = ['money', 'love', 'work', 'health', 'social'] as const
export type Category = (typeof CATEGORIES)[number]
type Effect = [money: number, love: number, work: number, health: number, social: number]

// 月の十神が各運勢に与える影響
const GOD_EFFECT: Record<TenGod, Effect> = {
  比肩: [-0.5, 0, 0.3, 0.5, 0.5],
  劫財: [-1.0, -0.3, 0, 0.3, 0.3],
  食神: [0.5, 1.0, 0.3, 0.8, 0.5],
  傷官: [0.5, 0.8, -0.8, -0.3, -0.3],
  偏財: [1.2, 0.8, 0.3, 0, 0.8],
  正財: [1.0, 0.5, 0.5, 0, 0.3],
  偏官: [0, 0.3, 0.8, -1.0, -0.3],
  正官: [0.3, 0.5, 1.2, 0, 0.5],
  偏印: [-0.5, -0.5, 0.3, -0.3, -0.5],
  印綬: [0, 0, 0.5, 0.8, 0.3],
}

// 日支(自分・パートナーの座)と月支の関係が与える影響
const DAY_BRANCH_EFFECT: Partial<Record<Relation, Effect>> = {
  支合: [0, 1.0, 0, 0, 0.5],
  三合: [0, 0.5, 0, 0, 0.8],
  比和: [0, 0, 0, 0, 0.3],
  冲: [0, -1.0, -0.3, -0.8, 0],
  刑: [0, 0, 0, -0.8, -0.3],
  害: [0, 0, 0, 0, -0.8],
}

// 月支の本気(蔵干の主な天干)
const MAIN_STEM = '癸己甲乙戊丙丁己庚辛戊壬'

/** 桃花(咸池): 三合の組ごとに決まる支 */
export function peachBlossom(b: number): number {
  if ([8, 0, 4].includes(b)) return 9 // 申子辰 → 酉
  if ([2, 6, 10].includes(b)) return 3 // 寅午戌 → 卯
  if ([5, 9, 1].includes(b)) return 6 // 巳酉丑 → 午
  return 0 // 亥卯未 → 子
}

export interface CategoryDays {
  good: number[]
  caution: number[]
}

export interface DayScorePart {
  kind: 'god' | 'relation' | 'rokuyo' | 'senjitsu' | 'peach'
  /** 十神名・関係名・六曜名・選日名・'money'(金運の選日)・'peach' */
  key: string
  effect: Effect
}

/**
 * ある日の5分野スコア(月運の「運勢別の良い日・注意日」と同じ規則)と、その内訳。
 * s は従来の計算順のまま足し込む(月運の結果を変えない)。parts は表示用の内訳で、s の計算には使わない。
 */
export function dayScoreDetail(p: Pillars, d: DayInfo): { s: Effect; parts: DayScorePart[] } {
  const dayBranch = BRANCHES.indexOf(p.day[1])
  const peach = [peachBlossom(dayBranch), peachBlossom(BRANCHES.indexOf(p.year[1]))]
  const b = BRANCHES.indexOf(d.dayPillar[1])
  const s: Effect = [0, 0, 0, 0, 0]
  const stemGod = tenGod(p.dayMaster, d.dayPillar[0])
  GOD_EFFECT[stemGod].forEach((v, i) => (s[i] += v))
  GOD_EFFECT[tenGod(p.dayMaster, MAIN_STEM[b])].forEach((v, i) => (s[i] += v * 0.5))
  const rel = branchRelation(dayBranch, b)
  DAY_BRANCH_EFFECT[rel]?.forEach((v, i) => (s[i] += v))
  const common = d.rokuyo === '大安' ? 0.3 : d.rokuyo === '仏滅' ? -0.3 : 0
  s.forEach((_, i) => (s[i] += common + (d.senjitsu.includes('天赦日') ? 0.5 : 0)))
  const moneyDays: Senjitsu[] = ['一粒万倍日', '寅の日', '巳の日', '己巳の日']
  const money = d.senjitsu.some((x) => moneyDays.includes(x))
  if (money) s[0] += 1
  const isPeach = peach.includes(b)
  if (isPeach) s[1] += 1
  if (d.rokuyo === '友引') { s[1] += 0.3; s[4] += 0.3 }
  if (d.rokuyo === '先勝') s[2] += 0.3

  // ---- 表示用の内訳(同じ規則を分解しただけ) ----
  const parts: DayScorePart[] = []
  const god = GOD_EFFECT[stemGod].map((v, i) => v + GOD_EFFECT[tenGod(p.dayMaster, MAIN_STEM[b])][i] * 0.5) as Effect
  parts.push({ kind: 'god', key: stemGod, effect: god })
  const re = DAY_BRANCH_EFFECT[rel]
  if (re) parts.push({ kind: 'relation', key: rel, effect: [...re] as Effect })
  if (d.rokuyo === '大安' || d.rokuyo === '仏滅') parts.push({ kind: 'rokuyo', key: d.rokuyo, effect: [common, common, common, common, common] })
  if (d.rokuyo === '友引') parts.push({ kind: 'rokuyo', key: d.rokuyo, effect: [0, 0.3, 0, 0, 0.3] })
  if (d.rokuyo === '先勝') parts.push({ kind: 'rokuyo', key: d.rokuyo, effect: [0, 0, 0.3, 0, 0] })
  if (d.senjitsu.includes('天赦日')) parts.push({ kind: 'senjitsu', key: '天赦日', effect: [0.5, 0.5, 0.5, 0.5, 0.5] })
  if (money) parts.push({ kind: 'senjitsu', key: 'money', effect: [1, 0, 0, 0, 0] })
  if (isPeach) parts.push({ kind: 'peach', key: 'peach', effect: [0, 1, 0, 0, 0] })
  return { s, parts }
}

export interface PersonalDaily {
  year: number
  month: number
  day: number
  weekday: number
  dayPillar: string
  rokuyo: Rokuyo
  /** 総合運(★2〜5) */
  overall: number
  scores: Record<Category, number>
  parts: DayScorePart[]
  /** 今日の注目: 加点が最も大きい根拠(なければ null) */
  topPart: DayScorePart | null
  /** 注意の根拠: 減点が最も大きい根拠(なければ null) */
  cautionPart: DayScorePart | null
  /** 最も点が低い分野(★2以下のときだけ) */
  cautionCategory: Category | null
}

const partSum = (e: Effect) => e.reduce((a, b) => a + b, 0)

/** 個人の今日の運勢: 日の点数を月運と同じ ★ 変換(基準3+点数、総合は3を中心に2倍に広げ★2を下限)にする */
export function getPersonalDaily(p: Pillars, year: number, month: number, day: number): PersonalDaily {
  const d = getDayInfo(year, month, day)
  const { s, parts } = dayScoreDetail(p, d)
  const clamp = (x: number) => Math.min(5, Math.max(1, Math.round(x)))
  const scores = Object.fromEntries(CATEGORIES.map((c, i) => [c, clamp(3 + s[i])])) as Record<Category, number>
  const overall = Math.max(2, clamp(3 + (s.reduce((a, b) => a + b, 0) / s.length) * 2))
  let topPart: DayScorePart | null = null
  let cautionPart: DayScorePart | null = null
  for (const x of parts) {
    const v = partSum(x.effect)
    if (v > 0 && (!topPart || v > partSum(topPart.effect))) topPart = x
    if (v < 0 && (!cautionPart || v < partSum(cautionPart.effect))) cautionPart = x
  }
  let cautionCategory: Category | null = null
  CATEGORIES.forEach((c, i) => {
    if (scores[c] <= 2 && (!cautionCategory || s[i] < s[CATEGORIES.indexOf(cautionCategory)])) cautionCategory = c
  })
  return {
    year, month, day, weekday: d.weekday, dayPillar: d.dayPillar, rokuyo: d.rokuyo,
    overall, scores, parts, topPart, cautionPart, cautionCategory,
  }
}

/**
 * 運勢別の良い日・注意日。日の干支を日干から見た十神と、日支との関係で各日の点数を出し、
 * 上位3日を良い日、下位2日を注意日にする。六曜・選日で少し補正する。
 */
function categoryDays(p: Pillars, days: DayInfo[]): Record<Category, CategoryDays> {
  const scored = days.map((d) => ({ day: d.day, s: dayScoreDetail(p, d).s }))

  return Object.fromEntries(
    CATEGORIES.map((c, i) => {
      const byScore = [...scored].sort((a, b) => b.s[i] - a.s[i] || a.day - b.day)
      const good = byScore.slice(0, 3).map((x) => x.day)
      const caution = [...byScore]
        .reverse()
        .filter((x) => !good.includes(x.day))
        .slice(0, 2)
        .map((x) => x.day)
      const asc = (a: number, b: number) => a - b
      return [c, { good: good.sort(asc), caution: caution.sort(asc) }]
    }),
  ) as Record<Category, CategoryDays>
}

export interface PersonalMonthly {
  year: number
  month: number
  monthPillar: string
  theme: TenGod
  luckyDays: number[]
  cautionDays: number[]
  /** 運勢別の良い日・注意日 */
  days: Record<Category, CategoryDays>
  overall: number
  scores: Record<Category, number>
  counts: Record<Element, number>
  strong: boolean
  /** 八字の中で最も少ない五行(健康運のセルフケアに使う) */
  weakElement: Element
  /** 身強なら日干が生じる五行(発散)、身弱なら日干を生む五行(補い) */
  luckyElement: Element
}

/** 個人の月運: 月干の十神をテーマに、運勢別スコアと開運日・注意日を出す(fromDay より前の日は除く) */
export function getPersonalMonthly(p: Pillars, year: number, month: number, fromDay = 1): PersonalMonthly {
  const monthPillar = getGapja(year, month, 15).monthPillarHanja
  const mBranch = BRANCHES.indexOf(monthPillar[1])
  const dayBranch = BRANCHES.indexOf(p.day[1])
  const yearBranch = BRANCHES.indexOf(p.year[1])
  const theme = tenGod(p.dayMaster, monthPillar[0])
  const branchGod = tenGod(p.dayMaster, MAIN_STEM[mBranch])
  const strong = isStrong(p)

  const s: Effect = [3, 3, 3, 3, 3]
  GOD_EFFECT[theme].forEach((v, i) => (s[i] += v))
  GOD_EFFECT[branchGod].forEach((v, i) => (s[i] += v * 0.5))
  DAY_BRANCH_EFFECT[branchRelation(dayBranch, mBranch)]?.forEach((v, i) => (s[i] += v))
  if (mBranch === peachBlossom(dayBranch) || mBranch === peachBlossom(yearBranch)) s[1] += 1

  // 身強は財・官・食傷の月、身弱は比劫・印の月に力を発揮しやすい
  const family = Math.floor(TEN_GODS.indexOf(theme) / 2) // 0比劫 1食傷 2財 3官 4印
  const fits = strong ? family >= 1 && family <= 3 : family === 0 || family === 4
  s.forEach((_, i) => (s[i] += fits ? 0.3 : -0.2))

  const clamp = (x: number) => Math.min(5, Math.max(1, Math.round(x)))
  const scores = Object.fromEntries(CATEGORIES.map((c, i) => [c, clamp(s[i])])) as Record<Category, number>
  // 平均すると幅が縮むので、3を中心に広げる。総合運は不安をあおらないよう★2を下限に。
  const overall = Math.max(2, clamp(3 + (s.reduce((a, b) => a + b, 0) / s.length - 3) * 2))

  const counts = elementCounts(p)
  const weakElement = ELEMENTS.reduce((a, b) => (counts[b] < counts[a] ? b : a))
  const dmIdx = ELEMENTS.indexOf(p.dayMasterElement)
  const luckyElement = strong ? ELEMENTS[(dmIdx + 1) % 5] : ELEMENTS[(dmIdx + 4) % 5]

  const days = getMonthDays(year, month).filter((d) => d.day >= fromDay)
  const { lucky, caution } = pickDays(dayBranch, days)
  return {
    year, month, monthPillar, theme,
    luckyDays: lucky, cautionDays: caution,
    days: categoryDays(p, days),
    overall, scores, counts, strong, weakElement, luckyElement,
  }
}

// ---- 干支別の運勢別ランキング(P3-2 / D8) ----

export interface ZodiacCategoryRow {
  branch: number
  /** 運勢別の点数(丸め前)と★(下限2) */
  raw: Record<Category, number>
  stars: Record<Category, number>
  rank: Record<Category, number>
  /** 根拠: 月干の十神 / 月支と干支の関係 / 月支が桃花か */
  theme: TenGod
  relation: Relation
  peach: boolean
}

/**
 * 指定月の干支別・運勢別ランキング。個人の月運と同じ表(GOD_EFFECT・DAY_BRANCH_EFFECT・桃花)を使い、
 * 干支には天干がないのでその支の本気(MAIN_STEM)を日干の代わりにする。身強・身弱の補正は四柱全体が要るので使わない。
 */
export function getZodiacCategoryRanking(year: number, month: number): ZodiacCategoryRow[] {
  const monthPillar = getGapja(year, month, 15).monthPillarHanja
  const mBranch = BRANCHES.indexOf(monthPillar[1])
  const overall = getZodiacMonthly(year, month).list
  const rows = Array.from({ length: 12 }, (_, b) => {
    const proxy = MAIN_STEM[b]
    const theme = tenGod(proxy, monthPillar[0])
    const branchGod = tenGod(proxy, MAIN_STEM[mBranch])
    const relation = branchRelation(b, mBranch)
    const s: Effect = [3, 3, 3, 3, 3]
    GOD_EFFECT[theme].forEach((v, i) => (s[i] += v))
    GOD_EFFECT[branchGod].forEach((v, i) => (s[i] += v * 0.5))
    DAY_BRANCH_EFFECT[relation]?.forEach((v, i) => (s[i] += v))
    const peach = mBranch === peachBlossom(b)
    if (peach) s[1] += 1
    const raw = Object.fromEntries(CATEGORIES.map((c, i) => [c, s[i]])) as Record<Category, number>
    const stars = Object.fromEntries(CATEGORIES.map((c, i) => [c, Math.min(5, Math.max(2, Math.round(s[i])))])) as Record<Category, number>
    return { branch: b, raw, stars, rank: {} as Record<Category, number>, theme, relation, peach }
  })
  for (const c of CATEGORIES) {
    ;[...rows]
      .sort((a, b) => b.raw[c] - a.raw[c] || overall[b.branch].score - overall[a.branch].score || a.branch - b.branch)
      .forEach((r, i) => (r.rank[c] = i + 1))
  }
  return rows
}

// ---- 個人の四柱 ----

/** 23時台の扱い。yaja: 日柱はその日のまま・時柱の干は翌日基準(万歳暦サイトの既定) / jo: 日柱を翌日に進める(朝子時) */
export type LateZi = 'yaja' | 'jo'

export interface BirthInput {
  year: number
  month: number
  day: number
  hour?: number
  minute?: number
  longitude: number
  /** 23時台の方式。未指定は 'yaja' */
  lateZi?: LateZi
}

export interface Pillars {
  year: string
  month: string
  day: string
  hour: string | null
  dayMaster: string
  dayMasterElement: Element
  correctedTime?: { hour: number; minute: number }
  /** 補正後の時刻が23時台で、lateZi の方式が結果に影響した */
  lateZiApplied?: boolean
}

/**
 * 均時差(分) = 真太陽時 − 平均太陽時。Meeus『Astronomical Algorithms』28章の式。
 * 日付(その日の正午)から求める。±16分ほどの範囲。
 */
export function equationOfTimeMin(year: number, month: number, day: number): number {
  const jd = Date.UTC(year, month - 1, day, 3) / 86400000 + 2440587.5 // 日本時間の正午(03:00 UT)
  const T = (jd - 2451545) / 36525
  const RAD = Math.PI / 180
  const L0 = (280.46646 + 36000.76983 * T) * RAD
  const M = (357.52911 + 35999.05029 * T) * RAD
  const e = 0.016708634 - 0.000042037 * T
  const eps = (23.439291 - 0.0130042 * T) * RAD
  const y = Math.tan(eps / 2) ** 2
  const E =
    y * Math.sin(2 * L0) - 2 * e * Math.sin(M) + 4 * e * y * Math.sin(M) * Math.cos(2 * L0) -
    0.5 * y * y * Math.sin(4 * L0) - 1.25 * e * e * Math.sin(2 * M)
  return E * (4 / RAD) // rad → 分(1rad = 4×(180/π) 分)
}

/** 出生地の経度補正 (経度−135)×4分 と均時差の合計(分, 四捨五入)。日本時間の時計 → 真太陽時 */
export function timeOffsetMin(input: Pick<BirthInput, 'year' | 'month' | 'day' | 'longitude'>): number {
  return Math.round((input.longitude - 135) * 4 + equationOfTimeMin(input.year, input.month, input.day))
}

const pillar60 = (i: number) => STEMS[((i % 60) + 60) % 10] + BRANCHES[((i % 60) + 60) % 12]
const jdn = (y: number, m: number, d: number) => {
  const a = Math.floor((14 - m) / 12)
  const y2 = y + 4800 - a
  const m2 = m + 12 * a - 3
  return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045
}

/**
 * 日柱。万歳暦ライブラリで求め、ライブラリが扱えない日(1956-12-31 など)はユリウス日数の式で求める。
 * 両者は 1900〜2000年代の全日(36,889日)で一致することを tests/verify.test.mjs で確認している。
 */
function dayPillarOf(year: number, month: number, day: number): string {
  try {
    return calculateSaju(year, month, day, 12, 0, { applyTimeCorrection: false }).dayPillarHanja
  } catch {
    return pillar60(jdn(year, month, day) + 49)
  }
}

/** 時柱: 日干と時刻(0〜23)から五鼠遁で。stemDay は子の刻の干を決める日(23時台は翌日の干) */
function hourPillarOf(stemDay: string, hour: number): string {
  const branch = Math.floor(((hour + 1) % 24) / 2)
  return STEMS[((STEMS.indexOf(stemDay[0]) % 5) * 2 + branch) % 10] + BRANCHES[branch]
}

/**
 * 年柱・月柱: 節入り時刻(sekki.ts)と出生時刻(日本時間の時計の時刻)を比べて決める。
 * 万歳暦の月柱は節入り日の扱いが年によってずれるため使わない。時刻不明なら正午とみなす。
 */
function yearMonthPillars(input: BirthInput): { year: string; month: string } {
  const ms = Date.UTC(input.year, input.month - 1, input.day, input.hour ?? 12, input.minute ?? 0) - 9 * 3600000
  const { monthIndex, sajuYear } = setsuAt(ms)
  const yearStem = (((sajuYear - 4) % 10) + 10) % 10
  const yearBranch = (((sajuYear - 4) % 12) + 12) % 12
  const monthStem = (((yearStem % 5) * 2 + 2) + monthIndex) % 10 // 五虎遁: 甲己年→丙寅月 …
  return {
    year: STEMS[yearStem] + BRANCHES[yearBranch],
    month: STEMS[monthStem] + BRANCHES[(monthIndex + 2) % 12],
  }
}

export function getPillars(input: BirthInput): Pillars {
  const ym = yearMonthPillars(input)
  let { year, month, day } = input
  let hour = input.hour
  let minute = input.minute ?? 0
  let correctedTime: Pillars['correctedTime']

  if (hour !== undefined) {
    const offsetMin = timeOffsetMin(input)
    const d = new Date(Date.UTC(year, month - 1, day, hour, minute + offsetMin))
    year = d.getUTCFullYear()
    month = d.getUTCMonth() + 1
    day = d.getUTCDate()
    hour = d.getUTCHours()
    minute = d.getUTCMinutes()
    if (offsetMin !== 0) correctedTime = { hour, minute }
  }

  let dayPillar = dayPillarOf(year, month, day)
  let hourPillar: string | null = null
  let lateZiApplied = false
  if (hour !== undefined) {
    if (hour === 23) {
      // 23時台: 時柱は子の刻。干は翌日の日干基準。'jo' なら日柱も翌日へ進める
      const next = new Date(Date.UTC(year, month - 1, day + 1))
      const nextDay = dayPillarOf(next.getUTCFullYear(), next.getUTCMonth() + 1, next.getUTCDate())
      hourPillar = hourPillarOf(nextDay, hour)
      if (input.lateZi === 'jo') dayPillar = nextDay
      lateZiApplied = true
    } else {
      hourPillar = hourPillarOf(dayPillar, hour)
    }
  }
  const dayMaster = dayPillar[0]
  return {
    year: ym.year,
    month: ym.month,
    day: dayPillar,
    hour: hourPillar,
    dayMaster,
    dayMasterElement: STEM_ELEMENT[STEMS.indexOf(dayMaster)],
    correctedTime,
    ...(lateZiApplied ? { lateZiApplied } : {}),
  }
}
