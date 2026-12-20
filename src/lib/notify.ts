// LINE公式アカウントの自動配信の文面。ビルド時に日付ごとの文面を line-messages.json に書き出し、
// api/line-notify.js が毎朝、その日の分があれば一斉配信する。暦の判定は koyomi.ts のものをそのまま使う。
// 配信するのは「毎月1日のお知らせ」と「最強開運日(天赦日 / 一粒万倍日×大安)の当日」だけ。
import { hasMonth, pathOf, SITE, YEARS } from '../routes.ts'
import { getDayInfo, getMonthDays, type DayInfo } from './koyomi.ts'

const WEEKDAYS = '日月火水木金土'

const label = (d: DayInfo) => `${d.month}月${d.day}日(${WEEKDAYS[d.weekday]})`

const reasons = (d: DayInfo) =>
  [...d.senjitsu.filter((s) => s === '天赦日' || s === '一粒万倍日'), ...(d.rokuyo === '大安' ? ['大安'] : [])].join('×')

const calendarUrl = (year: number) => (YEARS.includes(year) ? SITE + pathOf({ page: 'kichijitsu', year }) : `${SITE}/`)

export function messageFor(year: number, month: number, day: number): string | null {
  const today = getDayInfo(year, month, day)
  const best = today.luck === 'best'
  if (day !== 1 && !best) return null

  const lines: string[] = []
  if (best) lines.push(`🌸今日は最強開運日です`, `${label(today)} ${reasons(today)}`)

  if (day === 1) {
    if (lines.length) lines.push('')
    lines.push(`📅${year}年${month}月がはじまりました`)
    const days = getMonthDays(year, month).filter((d) => d.luck === 'best')
    if (days.length) lines.push('今月の最強開運日', ...days.map((d) => `・${label(d)} ${reasons(d)}`))
    const ym = { year, month }
    lines.push('', '▼干支別の今月の運勢', hasMonth(ym) ? SITE + pathOf({ page: 'unsei', ym }) : `${SITE}/`)
  } else {
    lines.push('', '▼開運日カレンダー', calendarUrl(year))
  }
  return lines.join('\n')
}

/** from の日から days 日分のうち、配信する日の { 'YYYY-MM-DD': 文面 } */
export function messageSchedule(from: { year: number; month: number; day: number }, days = 400): Record<string, string> {
  const out: Record<string, string> = {}
  const start = Date.UTC(from.year, from.month - 1, from.day)
  for (let i = 0; i < days; i++) {
    const d = new Date(start + i * 86400000)
    const text = messageFor(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate())
    if (text) out[d.toISOString().slice(0, 10)] = text
  }
  return out
}
