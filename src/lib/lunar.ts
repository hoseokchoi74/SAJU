// 農暦(旧暦)→新暦の変換。manseryeok の lunarToSolar は農暦11・12月(新暦では翌年)で誤るため使わず、
// 確実に動く solarToLunar を新暦の日付順に走査して逆引きする(docs/CALC_VERIFICATION.md 3-2)。
import { solarToLunar } from '@fullstackfamily/manseryeok'

export interface LunarInput {
  year: number
  month: number
  day: number
  leap: boolean
}
export interface SolarDate {
  year: number
  month: number
  day: number
}

interface L {
  year: number
  month: number
  day: number
  leap: boolean
}

/** 新暦→農暦。ライブラリの暦表に欠けている 1956-12-31 は、前後の日(11/29 → 12/1)から 農暦1956年11月30日 と確定できる */
function lunarOf(y: number, m: number, d: number): L {
  if (y === 1956 && m === 12 && d === 31) return { year: 1956, month: 11, day: 30, leap: false }
  const l = solarToLunar(y, m, d).lunar
  return { year: l.year, month: l.month, day: l.day, leap: l.isLeapMonth }
}

/** 月・閏の並び(閏月は同じ番号の月の直後)で大小比較できる数値にする */
const key = (l: L) => (l.year * 100 + l.month * 2 + (l.leap ? 1 : 0)) * 100 + l.day

/**
 * 農暦の日付を新暦に直す。存在しない日付(その月に30日がない、閏月がない年など)は null。
 * 対応範囲は農暦1900〜2050年(ライブラリの暦表の範囲)。
 */
export function lunarToSolarDate(input: LunarInput): SolarDate | null {
  const { year, month, day, leap } = input
  if (year < 1900 || year > 2049 || month < 1 || month > 12 || day < 1 || day > 30) return null
  const want = key({ year, month, day, leap })
  // 農暦Y年の日付は、新暦Y年1/1〜Y+1年2/末のどこかに入る。農暦と新暦はどちらも日付順なので二分探索できる
  let lo = Date.UTC(year, 0, 1) / 86400000
  let hi = Date.UTC(year + 1, 2, 1) / 86400000
  const at = (n: number): L => {
    const t = new Date(n * 86400000)
    return lunarOf(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate())
  }
  while (lo <= hi) {
    const mid = Math.floor((lo + hi) / 2)
    const k = key(at(mid))
    if (k === want) {
      const t = new Date(mid * 86400000)
      return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() }
    }
    if (k < want) lo = mid + 1
    else hi = mid - 1
  }
  return null
}

/** その農暦年に閏月があればその月番号、なければ 0 */
export function leapMonthOf(year: number): number {
  for (let m = 1; m <= 12; m++) if (lunarToSolarDate({ year, month: m, day: 1, leap: true })) return m
  return 0
}

/** その農暦月の日数(29 または 30)。存在しない月は 0 */
export function lunarMonthDays(year: number, month: number, leap: boolean): number {
  if (!lunarToSolarDate({ year, month, day: 1, leap })) return 0
  return lunarToSolarDate({ year, month, day: 30, leap }) ? 30 : 29
}
