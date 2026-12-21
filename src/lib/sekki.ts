// 節入り時刻の決定。
// 2004〜2027年は国立天文台(NAOJ)の公表値、それ以外は太陽視黄経の計算式を使う。
// ※ manseryeok の節気データは全年同じ固定値で、月柱の切り替わりも年によってずれるため使わない。
import { NAOJ_SETSU } from './setsu-naoj.ts'

const RAD = Math.PI / 180
const DAY = 86400000
const JST = 9 * 3600000
const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'

/** ΔT(TT−UT, 日)。Espenak & Meeus の多項式 */
function deltaT(year: number): number {
  const t = year - 2000
  let sec: number
  if (year < 1961) sec = 29.07 + 0.407 * (year - 1950) - (year - 1950) ** 2 / 233 + (year - 1950) ** 3 / 2547
  else if (year < 1986) sec = 45.45 + 1.067 * (year - 1975) - (year - 1975) ** 2 / 260 - (year - 1975) ** 3 / 718
  else if (year < 2005) sec = 63.86 + 0.3345 * t - 0.060374 * t ** 2 + 0.0017275 * t ** 3 + 0.000651814 * t ** 4 + 0.00002373599 * t ** 5
  else sec = 62.92 + 0.32217 * t + 0.005589 * t * t
  return sec / 86400
}

type Term = [number, number, number][]
// VSOP87D 地球の日心黄経(Meeus『Astronomical Algorithms』付録III の主要項。単位 1e-8 rad、τ=ユリウス千年)
const L0: Term = [[175347046,0,0],[3341656,4.6692568,6283.07585],[34894,4.6261,12566.1517],[3497,2.7441,5753.3849],[3418,2.8289,3.5231],[3136,3.6277,77713.7715],[2676,4.4181,7860.4194],[2343,6.1352,3930.2098],[1324,0.7425,11506.7698],[1273,2.0371,529.691],[1199,1.1096,1577.3435],[990,5.233,5884.927],[902,2.045,26.298],[857,3.508,398.149],[780,1.179,5223.694],[753,2.533,5507.553],[505,4.583,18849.228],[492,4.205,775.523],[357,2.92,0.067],[317,5.849,11790.629],[284,1.899,796.298],[271,0.315,10977.079],[243,0.345,5486.778],[206,4.806,2544.314],[205,1.869,5573.143],[202,2.458,6069.777],[156,0.833,213.299],[132,3.411,2942.463],[126,1.083,20.775],[115,0.645,0.98],[103,0.636,4694.003],[102,0.976,15720.839],[102,4.267,7.114],[99,6.21,2146.17],[98,0.68,155.42],[86,5.98,161000.69],[85,1.3,6275.96],[85,3.67,71430.7],[80,1.81,17260.15],[79,3.04,12036.46],[75,1.76,5088.63],[74,3.5,3154.69],[74,4.68,801.82],[70,0.83,9437.76],[62,3.98,8827.39],[61,1.82,7084.9],[57,2.78,6286.6],[56,4.39,14143.5],[56,3.47,6279.55],[52,0.19,12139.55],[52,1.33,1748.02],[51,0.28,5856.48],[49,0.49,1194.45],[41,5.37,8429.24],[41,2.4,19651.05],[39,6.17,10447.39],[37,6.04,10213.29],[37,2.57,1059.38],[36,1.71,2352.87],[36,1.78,6812.77],[33,0.59,17789.85],[30,0.44,83996.85],[30,2.74,1349.87],[25,3.16,4690.48]]
const L1: Term = [[628331966747,0,0],[206059,2.678235,6283.07585],[4303,2.6351,12566.1517],[425,1.59,3.523],[119,5.796,26.298],[109,2.966,1577.344],[93,2.59,18849.23],[72,1.14,529.69],[68,1.87,398.15],[67,4.41,5507.55],[59,2.89,5223.69],[56,2.17,155.42],[45,0.4,796.3],[36,0.47,775.52],[29,2.65,7.11],[21,5.34,0.98],[19,1.85,5486.78],[19,4.97,213.3],[17,2.99,6275.96],[16,0.03,2544.31],[16,1.43,2146.17],[15,1.21,10977.08],[12,2.83,1748.02],[12,3.26,5088.63],[12,5.27,1194.45],[12,2.08,4694],[11,0.77,553.57],[10,1.3,6286.6],[10,4.24,1349.87],[9,2.7,242.73],[9,5.64,951.72],[8,5.3,2352.87],[6,2.65,9437.76],[6,4.67,4690.48]]
const L2: Term = [[52919,0,0],[8720,1.0721,6283.0758],[309,0.867,12566.152],[27,0.05,3.52],[16,5.19,26.3],[16,3.68,155.42],[10,0.76,18849.23],[9,2.06,77713.77],[7,0.83,775.52],[5,4.66,1577.34],[4,1.03,7.11],[4,3.44,5573.14],[3,5.14,796.3],[3,6.05,5507.55],[3,1.19,242.73],[3,6.12,529.69],[3,0.31,398.15],[3,2.28,553.57],[2,4.38,5223.69],[2,3.75,0.98]]
const L3: Term = [[289,5.844,6283.076],[35,0,0],[17,5.49,12566.15],[3,5.2,155.42],[1,4.72,3.52],[1,5.3,18849.23],[1,5.97,242.73]]
const L4: Term = [[114,3.142,0],[8,4.13,6283.08],[1,3.84,12566.15]]
const L5: Term = [[1,3.14,0]]
const vsum = (t: Term, x: number) => t.reduce((s, [a, b, c]) => s + a * Math.cos(b + c * x), 0)

/**
 * 太陽の視黄経(度)。VSOP87 の主要項 + 章動 + 光行差。
 * NAOJ 2004〜2027年の288節気と比べ、平均 −0.54分・最大約1.1分・二乗平均0.6分の差(時刻側で平均分を補正)。
 */
export function solarLongitude(jd: number): number {
  const tau = (jd + deltaT(2000 + (jd - 2451545) / 365.25) - 2451545) / 365250
  const L = (vsum(L0, tau) + vsum(L1, tau) * tau + vsum(L2, tau) * tau ** 2 + vsum(L3, tau) * tau ** 3 + vsum(L4, tau) * tau ** 4 + vsum(L5, tau) * tau ** 5) / 1e8
  const T = tau * 10
  const R = 1.00013989 - 0.01671 * Math.cos((357.52911 + 35999.05029 * T) * RAD)
  const om = (125.04 - 1934.136 * T) * RAD
  const Ls = (280.4665 + 36000.7698 * T) * RAD
  const Lm = (218.3165 + 481267.8813 * T) * RAD
  // 章動(黄経)と光行差(秒角)
  const dpsi = -17.2 * Math.sin(om) - 1.32 * Math.sin(2 * Ls) - 0.23 * Math.sin(2 * Lm) + 0.21 * Math.sin(2 * om)
  const lon = L / RAD + 180 + (dpsi - 20.4898 / R) / 3600
  return ((lon % 360) + 360) % 360
}

const BIAS_MS = 0.54 * 60000

/** 太陽黄経が target 度になる時刻(UT の ms) */
function timeOfLongitude(target: number, guessMs: number): number {
  let jd = guessMs / DAY + 2440587.5
  for (let i = 0; i < 30; i++) {
    const diff = ((target - solarLongitude(jd) + 540) % 360) - 180
    jd += (diff / 360) * 365.2422
    if (Math.abs(diff) < 1e-8) break
  }
  return (jd - 2440587.5) * DAY + BIAS_MS
}

export interface Setsu {
  /** その節から始まる月の支(小寒=丑, 立春=寅, …, 大雪=子) */
  branch: string
  /** 節入り時刻(UT の ms) */
  ms: number
  /** 節入り日(日本時間)を YYYYMMDD の数値で */
  jstDate: number
  source: 'naoj' | 'calc'
}

const cache = new Map<number, Setsu[]>()

/** その年の12の節(小寒〜大雪)を時刻順に */
export function setsuOfYear(year: number): Setsu[] {
  const hit = cache.get(year)
  if (hit) return hit
  const naoj = NAOJ_SETSU[year]?.split(' ')
  const list: Setsu[] = []
  for (let k = 0; k < 12; k++) {
    let ms: number
    if (naoj) {
      const s = naoj[k]
      // 公表値は分単位(切り捨て)なので30秒を足して中央に寄せる
      ms = Date.UTC(year, +s.slice(0, 2) - 1, +s.slice(2, 4), +s.slice(4, 6), +s.slice(6, 8)) - JST + 30000
    } else {
      ms = timeOfLongitude((285 + 30 * k) % 360, Date.UTC(year, 0, 6) + k * 30.44 * DAY)
    }
    const j = new Date(ms + JST)
    list.push({
      branch: BRANCHES[(k + 1) % 12],
      ms,
      jstDate: j.getUTCFullYear() * 10000 + (j.getUTCMonth() + 1) * 100 + j.getUTCDate(),
      source: naoj ? 'naoj' : 'calc',
    })
  }
  cache.set(year, list)
  return list
}

/** 日本時間の日付が属する節月の支。節入り日は丸ごと新しい月として扱う(日本の選日の慣習) */
export function setsuBranchOfDate(year: number, month: number, day: number): string {
  const key = year * 10000 + month * 100 + day
  let branch = setsuOfYear(year - 1)[11].branch // 前年の大雪(子月)
  for (const s of setsuOfYear(year)) if (s.jstDate <= key) branch = s.branch
  return branch
}

/**
 * ある時刻(UT の ms)の節月と、立春で切り替わる年。四柱推命の年柱・月柱に使う。
 * monthIndex: 寅月=0 … 丑月=11
 */
export function setsuAt(ms: number): { monthIndex: number; sajuYear: number } {
  const y = new Date(ms + JST).getUTCFullYear()
  const all = [...setsuOfYear(y - 1), ...setsuOfYear(y)]
  let idx = -1
  for (let i = 0; i < all.length; i++) if (all[i].ms <= ms) idx = i
  // all[i] の k = i % 12: 小寒=0(丑), 立春=1(寅) … → 寅月=0 に揃える
  const k = idx % 12
  const monthIndex = (k + 11) % 12
  const risshun = setsuOfYear(y)[1].ms
  return { monthIndex, sajuYear: ms < risshun ? y - 1 : y }
}
