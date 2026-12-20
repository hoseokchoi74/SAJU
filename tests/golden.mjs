// 현행 계산 결과를 그대로 기록한 회귀 테스트용 값 (정확성 증명이 아니라 "바뀌지 않았는지" 확인용)
import { createHash } from 'node:crypto'
import { getDayInfo, getMonthDays, getPersonalMonthly, getPillars, getZodiacMonthly, getZodiacYearly } from '../src/lib/koyomi.ts'
import { setsuOfYear } from '../src/lib/sekki.ts'

const TOKYO = 139.69, OSAKA = 135.52, NAHA = 127.68, SAPPORO = 141.35, UNKNOWN = 135
const hash = (v) => createHash('sha256').update(JSON.stringify(v)).digest('hex').slice(0, 16)
const at = (y, m, d, hour, minute, longitude = UNKNOWN) => ({ year: y, month: m, day: d, hour, minute, longitude })

// 2026년 입춘 시각(일본시간) 전후
const risshun = new Date(setsuOfYear(2026)[1].ms + 9 * 3600000)
const [ry, rm, rd, rh] = [risshun.getUTCFullYear(), risshun.getUTCMonth() + 1, risshun.getUTCDate(), risshun.getUTCHours()]

export const CASES = {
  '입춘 1시간 전': at(ry, rm, rd, rh - 1, 0),
  '입춘 2시간 후': at(ry, rm, rd, rh + 2, 0),
  '입춘 당일 시각 모름': at(ry, rm, rd),
  '자정 직전 23시': at(1990, 5, 10, 23, 0),
  '자정 0시': at(1990, 5, 11, 0, 0),
  '시각 미입력(도쿄)': at(1985, 8, 15, undefined, undefined, TOKYO),
  '진태양시 도쿄': at(1985, 8, 15, 12, 0, TOKYO),
  '진태양시 오사카': at(1985, 8, 15, 12, 0, OSAKA),
  '보정으로 전날(나하 0시)': at(2000, 1, 1, 0, 0, NAHA),
  '보정으로 다음날(삿포로 23:50)': at(2000, 1, 1, 23, 50, SAPPORO),
  '해외·모름(135도)': at(1995, 12, 31, 18, 0),
  '윤일': at(2000, 2, 29, 9, 0, TOKYO),
  '선택 가능 최소 연도': at(1930, 1, 1, 6, 0, TOKYO),
}

export function snapshot() {
  return {
    pillars: Object.fromEntries(Object.entries(CASES).map(([k, v]) => [k, getPillars(v)])),
    personal2027_01: Object.fromEntries(Object.entries(CASES).map(([k, v]) => [k, hash(getPersonalMonthly(getPillars(v), 2027, 1))])),
    days: Object.fromEntries(['2026-02-04', '2026-12-31', '2027-07-14'].map((s) => [s, getDayInfo(...s.split('-').map(Number))])),
    calendarHash: Object.fromEntries([2026, 2027].map((y) => [y, hash(Array.from({ length: 12 }, (_, i) => getMonthDays(y, i + 1)))])),
    zodiacMonthlyHash: hash(Array.from({ length: 15 }, (_, i) => getZodiacMonthly(2026 + Math.floor((9 + i) / 12), ((9 + i) % 12) + 1))),
    zodiacYearly2027: getZodiacYearly(2027),
  }
}
