// 農暦→新暦の変換(P1-2)の検証。新暦 1930〜2030 の全日を農暦にして戻し、元の日付に戻ることを確認する。
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { solarToLunar } from '@fullstackfamily/manseryeok'
import { leapMonthOf, lunarMonthDays, lunarToSolarDate } from '../src/lib/lunar.ts'

test('全日往復: 新暦 1930-01-01〜2030-12-31 → 農暦 → 新暦 が元に戻る(36,890日、閏月・11/12月を含む)', () => {
  let n = 0
  for (let t = Date.UTC(1930, 0, 1); t <= Date.UTC(2030, 11, 31); t += 86400000) {
    const d = new Date(t)
    const y = d.getUTCFullYear(), m = d.getUTCMonth() + 1, day = d.getUTCDate()
    let l
    if (y === 1956 && m === 12 && day === 31) l = { year: 1956, month: 11, day: 30, isLeapMonth: false } // ライブラリの表に無い日
    else l = solarToLunar(y, m, day).lunar
    const back = lunarToSolarDate({ year: l.year, month: l.month, day: l.day, leap: l.isLeapMonth })
    assert.deepEqual(back, { year: y, month: m, day }, `${y}-${m}-${day} ← 農暦 ${l.year}/${l.month}${l.isLeapMonth ? '閏' : ''}/${l.day}`)
    n++
  }
  assert.equal(n, 36890)
})

test('既知の値: 旧正月・閏月・農暦11/12月', () => {
  assert.deepEqual(lunarToSolarDate({ year: 2000, month: 1, day: 1, leap: false }), { year: 2000, month: 2, day: 5 })
  assert.deepEqual(lunarToSolarDate({ year: 2024, month: 1, day: 1, leap: false }), { year: 2024, month: 2, day: 10 })
  assert.deepEqual(lunarToSolarDate({ year: 2020, month: 4, day: 1, leap: true }), { year: 2020, month: 5, day: 23 }) // 閏4月
  assert.deepEqual(lunarToSolarDate({ year: 1999, month: 11, day: 25, leap: false }), { year: 2000, month: 1, day: 1 }) // 翌年に入る11月
  assert.deepEqual(lunarToSolarDate({ year: 1956, month: 11, day: 30, leap: false }), { year: 1956, month: 12, day: 31 })
})

test('存在しない農暦日は null: 閏月のない年、30日のない月、範囲外', () => {
  assert.equal(lunarToSolarDate({ year: 2021, month: 4, day: 1, leap: true }), null) // 2021年に閏4月はない
  assert.equal(lunarToSolarDate({ year: 2020, month: 4, day: 1, leap: true })?.month, 5)
  assert.equal(lunarToSolarDate({ year: 2020, month: 13, day: 1, leap: false }), null)
  assert.equal(lunarToSolarDate({ year: 2020, month: 1, day: 31, leap: false }), null)
  assert.equal(lunarToSolarDate({ year: 1800, month: 1, day: 1, leap: false }), null)
  // 29日の月に30日を指定
  let found = false
  for (let m = 1; m <= 12 && !found; m++) if (lunarMonthDays(2023, m, false) === 29) { assert.equal(lunarToSolarDate({ year: 2023, month: m, day: 30, leap: false }), null); found = true }
  assert.ok(found)
})

test('閏月の年と月の日数', () => {
  assert.equal(leapMonthOf(2020), 4)
  assert.equal(leapMonthOf(2023), 2)
  assert.equal(leapMonthOf(2025), 6)
  assert.equal(leapMonthOf(2021), 0)
  for (let y = 1930; y <= 2030; y++) for (let m = 1; m <= 12; m++) assert.ok([29, 30].includes(lunarMonthDays(y, m, false)), `${y}/${m}`)
})
