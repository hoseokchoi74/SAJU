// 十二運星・大運・歳運(P1-6 / D7)。四柱の計算(koyomi.ts)は変更せず、結果を読むだけ。
import { setsuAt, setsuOfYear } from './sekki.ts'
import { BRANCHES, STEMS, branchRelation, tenGod, type Pillars, type Relation, type TenGod } from './koyomi.ts'

// ---- 十二運星 ----

export const TWELVE_STAGES = ['長生', '沐浴', '冠帯', '臨官', '帝旺', '衰', '病', '死', '墓', '絶', '胎', '養'] as const
export type Stage = (typeof TWELVE_STAGES)[number]

/** 甲乙丙丁戊己庚辛壬癸それぞれの長生の支(亥午寅酉寅酉巳子申卯) */
const LONGSHENG = [11, 6, 2, 9, 2, 9, 5, 0, 8, 3]

/** 日干 stem から見た支 branch の十二運星。陽干は順行、陰干は逆行(陽順陰逆) */
export function twelveStage(stem: string, branch: string): Stage {
  const s = STEMS.indexOf(stem)
  const b = BRANCHES.indexOf(branch)
  const start = LONGSHENG[s]
  const i = s % 2 === 0 ? (b - start + 12) % 12 : (start - b + 12) % 12
  return TWELVE_STAGES[i]
}

// ---- 大運 ----

export type Gender = 'M' | 'F'

export interface AgeYM {
  years: number
  months: number
}

/** 節までの時間差(分)を大運の開始年齢に換算する。3日=1年、1日=4か月(=360分で1か月)。日以下は捨てる */
export function ageFromMinutes(min: number): AgeYM {
  const m = Math.max(0, Math.floor(min))
  return { years: Math.floor(m / 4320), months: Math.floor((m % 4320) / 360) }
}

export interface Daeun {
  pillar: string
  /** 開始年齢(出生からの年・月) */
  from: AgeYM
  /** 開始日(新暦) */
  start: { year: number; month: number; day: number }
}

export interface DaeunResult {
  forward: boolean
  /** 出生から最初の大運に入るまで */
  first: AgeYM
  list: Daeun[]
}

export interface BirthForFlow {
  year: number
  month: number
  day: number
  hour?: number
  minute?: number
}

const pillarIndex = (pl: string) => {
  const s = STEMS.indexOf(pl[0])
  const b = BRANCHES.indexOf(pl[1])
  for (let n = s; n < 60; n += 10) if (n % 12 === b) return n
  throw new Error('invalid pillar ' + pl)
}
const pillarAt = (n: number) => STEMS[((n % 60) + 60) % 10] + BRANCHES[((n % 60) + 60) % 12]

const yang = (stem: string) => STEMS.indexOf(stem) % 2 === 0

/** 順行か逆行か: 年干が陽の男・陰の女は順行、その反対は逆行 */
export const isForward = (yearStem: string, gender: Gender) => yang(yearStem) === (gender === 'M')

function addYM(b: BirthForFlow, a: AgeYM) {
  const total = b.year * 12 + (b.month - 1) + a.years * 12 + a.months
  const year = Math.floor(total / 12)
  const month = (total % 12) + 1
  const day = Math.min(b.day, new Date(Date.UTC(year, month, 0)).getUTCDate())
  return { year, month, day }
}

export function getDaeun(p: Pillars, b: BirthForFlow, gender: Gender): DaeunResult {
  const forward = isForward(p.year[0], gender)
  // 月柱と同じく、入力の時計時刻(日本時間)で節入りと比べる。時刻不明は正午
  const birthMs = Date.UTC(b.year, b.month - 1, b.day, b.hour ?? 12, b.minute ?? 0) - 9 * 3600000
  const all = [...setsuOfYear(b.year - 1), ...setsuOfYear(b.year), ...setsuOfYear(b.year + 1)].map((s) => s.ms)
  const target = forward ? all.find((ms) => ms > birthMs)! : [...all].reverse().find((ms) => ms <= birthMs)!
  const first = ageFromMinutes(Math.abs(target - birthMs) / 60000)
  const base = pillarIndex(p.month)
  const list: Daeun[] = []
  for (let i = 0; i < 8; i++) {
    const from = { years: first.years + 10 * i, months: first.months }
    list.push({ pillar: pillarAt(base + (forward ? i + 1 : -(i + 1))), from, start: addYM(b, from) })
  }
  return { forward, first, list }
}

/** 今(日本時間の日付)が何番目の大運か。まだ最初の大運に入っていなければ -1 */
export function currentDaeun(r: DaeunResult, today: { year: number; month: number; day: number }): number {
  const key = (d: { year: number; month: number; day: number }) => d.year * 10000 + d.month * 100 + d.day
  let idx = -1
  r.list.forEach((d, i) => {
    if (key(d.start) <= key(today)) idx = i
  })
  return idx
}

// ---- 歳運 ----

export interface Seun {
  /** 立春で切り替わる年 */
  year: number
  pillar: string
  god: TenGod
  stage: Stage
  /** 日支との関係 */
  relation: Relation
}

export function seunOf(p: Pillars, year: number): Seun {
  const pillar = STEMS[(((year - 4) % 10) + 10) % 10] + BRANCHES[(((year - 4) % 12) + 12) % 12]
  return {
    year,
    pillar,
    god: tenGod(p.dayMaster, pillar[0]),
    stage: twelveStage(p.dayMaster, pillar[1]),
    relation: branchRelation(BRANCHES.indexOf(p.day[1]), BRANCHES.indexOf(pillar[1])),
  }
}

/** 今(ms)が属する立春年とその翌年の歳運 */
export function seunPair(p: Pillars, now: number = Date.now()): [Seun, Seun] {
  const y = setsuAt(now).sajuYear
  return [seunOf(p, y), seunOf(p, y + 1)]
}
