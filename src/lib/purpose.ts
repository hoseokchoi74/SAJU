// P1-5 目的別の開運日。六曜・選日・(任意で)日支との関係から日ごとの点を出す。
// 点数表は docs/P1-5_SPEC.md 4節のとおり。DayInfo と四柱エンジンは読むだけで変更しない。
import { BRANCHES, branchRelation, getDayInfo, peachBlossom, type DayInfo, type Pillars, type Relation, type Rokuyo } from './koyomi.ts'

export const PURPOSES = ['contract', 'marriage', 'move', 'car', 'wallet', 'travel', 'love'] as const
export type Purpose = (typeof PURPOSES)[number]

// 列順: 大安 友引 先勝 先負 赤口 仏滅
export const ROKUYO_COLS: Rokuyo[] = ['大安', '友引', '先勝', '先負', '赤口', '仏滅']
export const ROKUYO_W: Record<Purpose, number[]> = {
  contract: [2, 1, 1, 0, -1, -2],
  marriage: [2, 2, 1, 0, -1, -2],
  move: [2, 1, 1, 0, -1, -2],
  car: [2, 1, 1, 0, -1, -2],
  wallet: [1, 0, 0, 0, 0, -1],
  travel: [1, 1, 1, 0, 0, -1],
  love: [1, 2, 0, 0, -1, -1],
}

// 列順: 天赦日 一粒万倍日 寅の日 巳の日 己巳の日(己巳の日は巳の日と重ねて数えない)
export const SENJITSU_COLS = ['天赦日', '一粒万倍日', '寅の日', '巳の日', '己巳の日'] as const
export const SENJITSU_W: Record<Purpose, number[]> = {
  contract: [3, 2, 1, 1, 1],
  marriage: [3, 2, -1, 0, 0],
  move: [3, 1, 0, 0, 0],
  car: [3, 2, 1, 1, 1],
  wallet: [3, 2, 2, 2, 3],
  travel: [3, 1, 2, 0, 0],
  love: [3, 1, 0, 0, 0],
}

// 日支との関係(個人モード)。冲は推薦から外す。
export const RELATION_W: Partial<Record<Relation, number>> = { 支合: 2, 三合: 1, 比和: 0, 平: 0, 害: -1, 刑: -1, 冲: -3 }
export const PEACH_W = 2 // 告白・デートのみ

// 不成就日(旧暦の月 → 日)。閏月は適用しない。旅行には適用しない。
export const FUJOJU: Record<number, number[]> = {
  1: [3, 11, 19, 27], 2: [2, 10, 18, 26], 3: [1, 9, 17, 25], 4: [4, 12, 20, 28], 5: [5, 13, 21, 29], 6: [6, 14, 22, 30],
  7: [3, 11, 19, 27], 8: [2, 10, 18, 26], 9: [1, 9, 17, 25], 10: [4, 12, 20, 28], 11: [5, 13, 21, 29], 12: [6, 14, 22, 30],
}
export const FUJOJU_W = -3
export const FUJOJU_EXEMPT: Purpose[] = ['travel']

export interface PurposePart {
  kind: 'rokuyo' | 'senjitsu' | 'relation' | 'peach' | 'fujoju'
  key: string
  v: number
}
export interface PurposeDay {
  day: DayInfo
  score: number
  parts: PurposePart[]
  /** 個人モードで日支と冲の日: 点数に関わらず推薦しない */
  excluded: boolean
  tier: 'best' | 'good' | null
  avoid: boolean
}

export const TIER_BEST = 5
export const TIER_GOOD = 3
export const AVOID_AT = -2

export function isFujoju(d: DayInfo): boolean {
  return !d.lunar.isLeapMonth && FUJOJU[d.lunar.month]?.includes(d.lunar.day) === true
}

export function scorePurposeDay(d: DayInfo, purpose: Purpose, p?: Pillars | null): PurposeDay {
  const parts: PurposePart[] = []
  const add = (kind: PurposePart['kind'], key: string, v: number) => v !== 0 && parts.push({ kind, key, v })
  add('rokuyo', d.rokuyo, ROKUYO_W[purpose][ROKUYO_COLS.indexOf(d.rokuyo)])
  SENJITSU_COLS.forEach((k, i) => d.senjitsu.includes(k) && add('senjitsu', k, SENJITSU_W[purpose][i]))
  if (!FUJOJU_EXEMPT.includes(purpose) && isFujoju(d)) add('fujoju', 'fujoju', FUJOJU_W)
  let excluded = false
  if (p) {
    const own = BRANCHES.indexOf(p.day[1])
    const b = BRANCHES.indexOf(d.dayPillar[1])
    const rel = branchRelation(own, b)
    add('relation', rel, RELATION_W[rel] ?? 0)
    if (rel === '冲') excluded = true
    if (purpose === 'love' && [peachBlossom(own), peachBlossom(BRANCHES.indexOf(p.year[1]))].includes(b)) add('peach', 'peach', PEACH_W)
  }
  const score = parts.reduce((a, x) => a + x.v, 0)
  const tier = excluded ? null : score >= TIER_BEST ? 'best' : score >= TIER_GOOD ? 'good' : null
  return { day: d, score, parts, excluded, tier, avoid: score <= AVOID_AT }
}

export type WeekFilter = 'all' | 'weekend' | 'weekday'
export type Range = 'rest' | 'next' | 'd60'

const keyOf = (y: number, m: number, d: number) => y * 10000 + m * 100 + d

/** 期間の日付(日本時間の今日から)。過去の日は含めない。 */
export function rangeDays(range: Range, today: { year: number; month: number; day: number }): DayInfo[] {
  const out: DayInfo[] = []
  if (range === 'next') {
    const nm = today.month === 12 ? { y: today.year + 1, m: 1 } : { y: today.year, m: today.month + 1 }
    const n = new Date(nm.y, nm.m, 0).getDate()
    for (let d = 1; d <= n; d++) out.push(getDayInfo(nm.y, nm.m, d))
    return out
  }
  const n = range === 'rest' ? new Date(today.year, today.month, 0).getDate() - today.day + 1 : 60
  for (let i = 0; i < n; i++) {
    const t = new Date(Date.UTC(today.year, today.month - 1, today.day + i))
    out.push(getDayInfo(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()))
  }
  return out
}

export function findPurposeDays(
  purpose: Purpose,
  days: DayInfo[],
  opts: { p?: Pillars | null; week?: WeekFilter; today?: { year: number; month: number; day: number } } = {},
): { recommended: PurposeDay[]; avoid: PurposeDay[] } {
  const t = opts.today
  const all = days
    .filter((d) => !t || keyOf(d.year, d.month, d.day) >= keyOf(t.year, t.month, t.day))
    .filter((d) => (opts.week === 'weekend' ? d.weekday === 0 || d.weekday === 6 : opts.week === 'weekday' ? d.weekday >= 1 && d.weekday <= 5 : true))
    .map((d) => scorePurposeDay(d, purpose, opts.p))
  const byDate = (a: PurposeDay, b: PurposeDay) => keyOf(a.day.year, a.day.month, a.day.day) - keyOf(b.day.year, b.day.month, b.day.day)
  const recommended = all.filter((x) => x.tier).sort((a, b) => b.score - a.score || byDate(a, b)).slice(0, 5)
  const avoid = all.filter((x) => x.avoid).sort((a, b) => a.score - b.score || byDate(a, b)).slice(0, 3)
  return { recommended, avoid }
}
