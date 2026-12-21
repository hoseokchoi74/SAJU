// 計算根拠の表示用補助(P0-4)。表示する補正後の日時が、実際の計算(getPillars)と一致することを確認する。
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { correctionOf, setsuNoteOf } from '../src/lib/basis.ts'
import { getPillars } from '../src/lib/koyomi.ts'
import { setsuOfYear } from '../src/lib/sekki.ts'

const LON = [139.69, 135.52, 127.68, 141.35, 130.4, 126.98, 129.08, 135, 134.69]
const b = (year, month, day, hour, minute, longitude = 135) => ({ year, month, day, hour, minute, longitude, prefecture: 'x' })

test('表示する補正後の時刻が getPillars の補正時刻と一致する', () => {
  let n = 0
  for (const lon of LON)
    for (const [y, m, d] of [[2015, 6, 15], [2000, 1, 1], [2024, 2, 29], [2010, 12, 31]])
      for (const [h, mi] of [[0, 5], [0, 40], [11, 59], [12, 0], [23, 20], [23, 55]]) {
        const c = correctionOf(b(y, m, d, h, mi, lon))
        const real = getPillars({ year: y, month: m, day: d, hour: h, minute: mi, longitude: lon })
        if (c.offsetMin === 0) assert.equal(real.correctedTime, undefined)
        else assert.deepEqual(real.correctedTime, { hour: c.corrected.hour, minute: c.corrected.minute })
        n++
      }
  assert.equal(n, LON.length * 24)
})

test('日付をまたぐ補正と時刻不明', () => {
  const naha = correctionOf(b(2000, 1, 1, 0, 10, 127.68))
  assert.deepEqual([naha.dayShift, naha.corrected.month, naha.corrected.day, naha.corrected.hour, naha.corrected.minute], [-1, 12, 31, 23, 38])
  const sapporo = correctionOf(b(2000, 1, 1, 23, 50, 141.35))
  assert.equal(sapporo.dayShift, 1)
  assert.equal(correctionOf(b(2000, 1, 1, undefined, undefined, 141.35)).corrected, null)
})

test('節入りに近い出生・節入り日の時刻不明を検出する', () => {
  const r = setsuOfYear(2026)[1] // 立春(NAOJ)
  const j = new Date(r.ms + 9 * 3600000)
  const near = setsuNoteOf(b(j.getUTCFullYear(), j.getUTCMonth() + 1, j.getUTCDate(), j.getUTCHours(), Math.max(0, j.getUTCMinutes() - 10)))
  assert.equal(near.kind, 'near')
  assert.equal(near.name, '立春')
  assert.equal(near.estimated, false)
  assert.equal(setsuNoteOf(b(2026, 6, 15, 12, 0)), null)
  const unknown = setsuNoteOf(b(2026, 2, 4, undefined, undefined))
  assert.equal(unknown.kind, 'unknownTime')
  assert.equal(unknown.name, '立春')
  // 範囲外の年(計算式)は「推定」と表示する
  const old = setsuOfYear(1990)[1]
  const oj = new Date(old.ms + 9 * 3600000)
  assert.equal(setsuNoteOf(b(1990, oj.getUTCMonth() + 1, oj.getUTCDate(), oj.getUTCHours(), oj.getUTCMinutes())).estimated, true)
})
