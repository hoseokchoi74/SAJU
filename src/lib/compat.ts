// 相性診断(P3-3 / D9)。四柱の計算(koyomi.ts)は変更せず、二人の結果を読むだけ。時柱は使わない。
import { BRANCHES, STEMS, STEM_ELEMENT, BRANCH_ELEMENT, branchRelation, peachBlossom, tenGod, type Element, type Pillars, type Relation, type TenGod } from './koyomi.ts'

export type CompatKind = 'love' | 'work'
export const FACTORS = ['heart', 'life', 'value', 'balance', 'charm'] as const
export type FactorKey = (typeof FACTORS)[number]

const ELEMENTS: Element[] = ['木', '火', '土', '金', '水']

/** 天干合(甲己・乙庚・丙辛・丁壬・戊癸)。合化した五行の判定はしない */
export const STEM_HAP: [string, string][] = [['甲', '己'], ['乙', '庚'], ['丙', '辛'], ['丁', '壬'], ['戊', '癸']]
export const isStemHap = (a: string, b: string) => STEM_HAP.some(([x, y]) => (x === a && y === b) || (x === b && y === a))

const RELATION_ADJ: Record<Relation, number> = { 支合: 2, 三合: 1.5, 比和: 0.5, 平: 0, 害: -1, 刑: -1, 冲: -1.5 }

const clampStars = (x: number) => Math.min(5, Math.max(2, Math.round(x)))

const stemEl = (s: string) => STEM_ELEMENT[STEMS.indexOf(s)]
const branchIdx = (pl: string) => BRANCHES.indexOf(pl[1])

/** 十神の加点: 互いを助ける関係 +1、緊張する関係 -1 */
const godAdj = (g: TenGod) => (g === '食神' || g === '正財' || g === '印綬' ? 1 : g === '偏官' || g === '傷官' ? -1 : 0)

/** 時柱を除いた五行の数 */
export function countsNoHour(p: Pillars): Record<Element, number> {
  const c: Record<Element, number> = { 木: 0, 火: 0, 土: 0, 金: 0, 水: 0 }
  for (const pl of [p.year, p.month, p.day]) {
    c[stemEl(pl[0])]++
    c[BRANCH_ELEMENT[BRANCHES.indexOf(pl[1])]]++
  }
  return c
}

const weakest = (c: Record<Element, number>) => ELEMENTS.reduce((a, b) => (c[b] < c[a] ? b : a))

export interface FactorBasis {
  heart: { a: string; b: string; hap: boolean; same: boolean; godAB: TenGod; godBA: TenGod }
  life: { a: string; b: string; relation: Relation }
  value: { a: string; b: string; relation: Relation }
  balance: {
    /** Aに少ない五行をBが持つ数 / Bに少ない五行をAが持つ数 */
    aNeeds: { element: Element; count: number }
    bNeeds: { element: Element; count: number }
    crowded: Element | null
  }
  charm: { aToB: boolean; bToA: boolean }
}

export interface CompatFactor<K extends FactorKey = FactorKey> {
  key: K
  raw: number
  stars: number
}

export interface Compat {
  factors: { [K in FactorKey]: CompatFactor<K> }
  basis: FactorBasis
  /** ①〜④の平均(恋愛の観点は⑤も含む) */
  total: { work: number; love: number }
}

export function compat(A: Pillars, B: Pillars): Compat {
  // ① 気持ちの通じやすさ(日干)
  const dA = A.dayMaster
  const dB = B.dayMaster
  const hap = isStemHap(dA, dB)
  const same = stemEl(dA) === stemEl(dB)
  const godAB = tenGod(dA, dB)
  const godBA = tenGod(dB, dA)
  const heartRaw = 3 + (hap ? 2 : 0) + (!hap && same ? 1 : 0) + (godAdj(godAB) + godAdj(godBA)) / 2

  // ② 暮らしのリズム(日支) ③ 価値観・縁(年支)
  const lifeRel = branchRelation(branchIdx(A.day), branchIdx(B.day))
  const valueRel = branchRelation(branchIdx(A.year), branchIdx(B.year))

  // ④ 補い合い(五行)
  const cA = countsNoHour(A)
  const cB = countsNoHour(B)
  const wA = weakest(cA)
  const wB = weakest(cB)
  const aNeeds = { element: wA, count: cB[wA] }
  const bNeeds = { element: wB, count: cA[wB] }
  const crowded = ELEMENTS.find((e) => cA[e] >= 3 && cB[e] >= 3) ?? null
  const balanceRaw = 3 + (aNeeds.count >= 2 ? 1 : 0) + (bNeeds.count >= 2 ? 1 : 0) + (crowded ? -0.5 : 0)

  // ⑤ 魅力・刺激(桃花)。日支か年支が相手の桃花の支にあたる
  const peachOf = (p: Pillars) => [peachBlossom(branchIdx(p.day)), peachBlossom(branchIdx(p.year))]
  const hits = (p: Pillars, other: Pillars) => peachOf(other).includes(branchIdx(p.day)) || peachOf(other).includes(branchIdx(p.year))
  const aToB = hits(A, B)
  const bToA = hits(B, A)
  const charmRaw = 3 + (aToB ? 1 : 0) + (bToA ? 1 : 0)

  const mk = <K extends FactorKey>(key: K, raw: number): CompatFactor<K> => ({ key, raw, stars: clampStars(raw) })
  const factors = {
    heart: mk('heart', heartRaw),
    life: mk('life', 3 + RELATION_ADJ[lifeRel]),
    value: mk('value', 3 + RELATION_ADJ[valueRel]),
    balance: mk('balance', balanceRaw),
    charm: mk('charm', charmRaw),
  }
  const four = [factors.heart, factors.life, factors.value, factors.balance].map((f) => f.stars)
  const avg = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) / xs.length)
  return {
    factors,
    basis: {
      heart: { a: dA, b: dB, hap, same, godAB, godBA },
      life: { a: A.day[1], b: B.day[1], relation: lifeRel },
      value: { a: A.year[1], b: B.year[1], relation: valueRel },
      balance: { aNeeds, bNeeds, crowded },
      charm: { aToB, bToA },
    },
    total: { work: avg(four), love: avg([...four, factors.charm.stars]) },
  }
}
