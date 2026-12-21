// 사주 계산의 독립 검증기. 엔진(koyomi.ts / sekki.ts / manseryeok)의 코드를 쓰지 않고,
//  - 일주: 율리우스 일수(JDN) 공식
//  - 시주: 오서둔(五鼠遁) 공식. 23시대는 子시, 간은 다음 날 일간 기준(lateZi 'yaja': 일주는 그날 그대로 / 'jo': 일주를 다음 날로)
//  - 연주·월주: 국립천문대(NAOJ) 절입표 원문(src/lib/setsu-naoj.ts의 문자열)과 시각 비교 — 2004~2027년만
// 으로 사주 네 기둥을 따로 구한다. 계산 규칙을 바꾸는 것이 아니라 "현재 결과가 맞는지" 확인하는 용도.
import { NAOJ_SETSU } from '../src/lib/setsu-naoj.ts'
import { timeOffsetMin } from '../src/lib/koyomi.ts' // 균시차 포함 보정량만 엔진 값을 쓴다(균시차 자체는 verify.test.mjs에서 독립 공식으로 따로 검증)

export const STEMS = '甲乙丙丁戊己庚辛壬癸'
export const BRANCHES = '子丑寅卯辰巳午未申酉戌亥'
const pillar60 = (i) => STEMS[((i % 60) + 60) % 10] + BRANCHES[((i % 60) + 60) % 12]

export function jdn(y, m, d) {
  const a = Math.floor((14 - m) / 12)
  const y2 = y + 4800 - a
  const m2 = m + 12 * a - 3
  return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) - Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045
}

/** 일주(양력 날짜) */
export const dayPillar = (y, m, d) => pillar60(jdn(y, m, d) + 49)

/** 시주: 일간과 시각(0~23)으로. stemDay는 子시의 간을 정하는 날의 일주(23시대는 다음 날) */
export function hourPillar(stemDay, hour) {
  const branch = Math.floor(((hour + 1) % 24) / 2)
  return STEMS[((STEMS.indexOf(stemDay[0]) % 5) * 2 + branch) % 10] + BRANCHES[branch]
}

/** 보정 후 날짜·시각(c)에서 일주·시주. lateZi: 'yaja'(기본) | 'jo' */
export function dayHour(c, lateZi = 'yaja') {
  let dp = dayPillar(c.y, c.m, c.d)
  if (c.hour !== 23) return { day: dp, hour: hourPillar(dp, c.hour) }
  const n = new Date(Date.UTC(c.y, c.m - 1, c.d + 1))
  const next = dayPillar(n.getUTCFullYear(), n.getUTCMonth() + 1, n.getUTCDate())
  return { day: lateZi === 'jo' ? next : dp, hour: hourPillar(next, 23) }
}

/** 진태양시 보정: (경도−135)×4분 + 균시차를 일본시간 시계에 더해 날짜·시각을 다시 구한다 */
export function corrected(y, m, d, hour, minute, longitude) {
  const t = new Date(Date.UTC(y, m - 1, d, hour, minute + timeOffsetMin({ year: y, month: m, day: d, longitude })))
  return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate(), hour: t.getUTCHours(), minute: t.getUTCMinutes() }
}

/** NAOJ 표를 (일본시간 시각 ms, 월지 번호 0=子) 목록으로. 분 단위 공표값이라 30초를 더한다 */
export const NAOJ_YEARS = Object.keys(NAOJ_SETSU).map(Number)
const SETSU_BRANCH = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 0] // 小寒=丑 … 大雪=子
export function naojSetsu(year) {
  return (NAOJ_SETSU[year] ?? '').split(' ').filter(Boolean).map((s, k) => ({
    jstMs: Date.UTC(year, +s.slice(0, 2) - 1, +s.slice(2, 4), +s.slice(4, 6), +s.slice(6, 8)) + 30000,
    branch: SETSU_BRANCH[k],
    k,
  }))
}

/** 연주·월주(2004~2027, 일본시간의 시계 시각으로 지정). 시각을 모르면 12:00으로 본다 */
export function yearMonthPillars(y, m, d, hour = 12, minute = 0) {
  const t = Date.UTC(y, m - 1, d, hour, minute)
  const all = [...naojSetsu(y - 1), ...naojSetsu(y)]
  let last = null
  for (const s of all) if (s.jstMs <= t) last = s
  if (!last || !naojSetsu(y)[1]) return null // 표 범위(2004~2027) 밖
  const risshun = naojSetsu(y)[1].jstMs
  const sajuYear = t < risshun ? y - 1 : y
  const yearStem = (((sajuYear - 4) % 10) + 10) % 10
  const monthIndex = (last.branch + 10) % 12 // 寅月=0
  const monthStem = ((yearStem % 5) * 2 + 2 + monthIndex) % 10
  return {
    year: STEMS[yearStem] + BRANCHES[(((sajuYear - 4) % 12) + 12) % 12],
    month: STEMS[monthStem] + BRANCHES[last.branch],
  }
}

/** 네 기둥 전체(2004~2027 범위). input은 일본시간의 시계 시각 + 출생지 경도 */
export function pillarsOracle({ year, month, day, hour, minute = 0, longitude = 135, lateZi = 'yaja' }) {
  const ym = yearMonthPillars(year, month, day, hour ?? 12, hour === undefined ? 0 : minute)
  if (!ym) return null
  if (hour === undefined) return { ...ym, day: dayPillar(year, month, day), hour: null }
  const c = corrected(year, month, day, hour, minute, longitude)
  return { ...ym, ...dayHour(c, lateZi) }
}
