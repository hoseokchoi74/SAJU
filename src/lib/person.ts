// 生年月日の入力値から四柱を出す(BirthForm と同じ規則。相性診断の二人分の入力で使う)
import { PREFECTURES } from '../data/content.ts'
import type { BirthSummary } from './basis.ts'
import { todayJst } from './jst.ts'
import { getPillars, type Pillars } from './koyomi.ts'
import { lunarMonthDays, lunarToSolarDate } from './lunar.ts'

export interface PersonState {
  y: number
  m: number
  d: number
  /** -1 = 時刻不明 */
  h: number
  pref: number
  cal: 'solar' | 'lunar'
  leap: boolean
  lateZi: 'yaja' | 'jo'
}

export const initialPerson = (): PersonState => ({ y: 1990, m: 1, d: 1, h: -1, pref: 12, cal: 'solar', leap: false, lateZi: 'yaja' })

export type PersonError = 'future' | 'calc' | 'lunar'

export function computePerson(s: PersonState): { p: Pillars; birth: BirthSummary } | { error: PersonError } {
  const maxDay = s.cal === 'lunar' ? lunarMonthDays(s.y, s.m, s.leap) || 30 : new Date(s.y, s.m, 0).getDate()
  let sy = s.y, sm = s.m, sd = Math.min(s.d, maxDay)
  let lunar: BirthSummary['lunar']
  if (s.cal === 'lunar') {
    const r = lunarToSolarDate({ year: s.y, month: s.m, day: sd, leap: s.leap })
    if (!r) return { error: 'lunar' }
    lunar = { year: s.y, month: s.m, day: sd, leap: s.leap }
    sy = r.year; sm = r.month; sd = r.day
  }
  const t = todayJst()
  if (sy * 10000 + sm * 100 + sd > t.year * 10000 + t.month * 100 + t.day) return { error: 'future' }
  const birth: BirthSummary = {
    year: sy, month: sm, day: sd, lunar,
    hour: s.h < 0 ? undefined : s.h,
    minute: s.h < 0 ? undefined : 0,
    prefecture: PREFECTURES[s.pref][0],
    longitude: PREFECTURES[s.pref][1],
    lateZi: s.h === 23 ? s.lateZi : undefined,
  }
  try {
    return { p: getPillars(birth), birth }
  } catch {
    return { error: 'calc' }
  }
}
