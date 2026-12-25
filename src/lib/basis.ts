// 鑑定結果に「どの条件で計算したか」を示すための補助(表示用)。四柱そのものの計算は koyomi.ts が行い、ここでは変更しない。
import { setsuOfYear } from './sekki.ts'
import { timeOffsetMin } from './koyomi.ts'

export interface BirthSummary {
  year: number
  month: number
  day: number
  /** 時刻不明なら undefined */
  hour?: number
  minute?: number
  prefecture: string
  longitude: number
  /** 旧暦で入力した場合の元の日付(year/month/day は新暦に変換した値) */
  lunar?: { year: number; month: number; day: number; leap: boolean }
  /** 23時台の方式。未指定は夜子時(yaja) */
  lateZi?: 'yaja' | 'jo'
  /** 大運の順行・逆行に使う。未入力なら大運は出さない(表示用。四柱の計算には使わない) */
  gender?: 'M' | 'F'
}

export interface Correction {
  /** 真太陽時への補正(分)。(経度−135)×4 + 均時差 を四捨五入 */
  offsetMin: number
  /** 補正後の日付・時刻(時刻不明なら null) */
  corrected: { year: number; month: number; day: number; hour: number; minute: number } | null
  /** 補正で日付が変わったか(-1 前日 / 0 同じ / 1 翌日) */
  dayShift: -1 | 0 | 1
}

/** getPillars と同じ式(経度補正+均時差)で補正後の日時を出す(画面表示用。四柱の計算には使わない) */
export function correctionOf(b: BirthSummary): Correction {
  const offsetMin = timeOffsetMin(b)
  if (b.hour === undefined) return { offsetMin, corrected: null, dayShift: 0 }
  const d = new Date(Date.UTC(b.year, b.month - 1, b.day, b.hour, (b.minute ?? 0) + offsetMin))
  const corrected = { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), hour: d.getUTCHours(), minute: d.getUTCMinutes() }
  const dayShift = Math.sign(Date.UTC(corrected.year, corrected.month - 1, corrected.day) - Date.UTC(b.year, b.month - 1, b.day)) as -1 | 0 | 1
  return { offsetMin, corrected, dayShift }
}

const SETSU_NAMES = ['小寒', '立春', '啓蟄', '清明', '立夏', '芒種', '小暑', '立秋', '白露', '寒露', '立冬', '大雪']
const JST = 9 * 3600000

export interface SetsuNote {
  /** near: 節入りに近い出生 / unknownTime: 節入り日なのに時刻が不明 */
  kind: 'near' | 'unknownTime'
  name: string
  /** 節入り時刻(日本時間) */
  hour: number
  minute: number
  /** near のとき、節入りまでの差(分) */
  minutes?: number
  /** 計算式による節入り(誤差が最大約2分)か */
  estimated: boolean
}

/** 節入り(月柱が切り替わる時刻)に近い出生か。入力した時計の時刻(補正前)で月柱を判定しているのと同じ基準で見る */
export function setsuNoteOf(b: BirthSummary, windowMin = 30): SetsuNote | null {
  const key = b.year * 10000 + b.month * 100 + b.day
  const all = [...setsuOfYear(b.year - 1), ...setsuOfYear(b.year), ...setsuOfYear(b.year + 1)]
  const names = [...SETSU_NAMES, ...SETSU_NAMES, ...SETSU_NAMES]
  const at = (ms: number) => {
    const j = new Date(ms + JST)
    return { hour: j.getUTCHours(), minute: j.getUTCMinutes() }
  }
  if (b.hour === undefined) {
    const i = all.findIndex((s) => s.jstDate === key)
    return i < 0 ? null : { kind: 'unknownTime', name: names[i], ...at(all[i].ms), estimated: all[i].source === 'calc' }
  }
  const birth = Date.UTC(b.year, b.month - 1, b.day, b.hour, b.minute ?? 0) - JST
  let best = -1
  all.forEach((s, i) => {
    if (best < 0 || Math.abs(s.ms - birth) < Math.abs(all[best].ms - birth)) best = i
  })
  const diff = Math.abs(all[best].ms - birth) / 60000
  if (diff > windowMin) return null
  return { kind: 'near', name: names[best], ...at(all[best].ms), minutes: Math.round(diff), estimated: all[best].source === 'calc' }
}
