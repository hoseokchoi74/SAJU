// 目的別の開運日(P1-5)。docs/P1-5_SPEC.md の点数表と実装の一致、手計算の事例、不変条件を確認する。
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getDayInfo, getPillars } from '../src/lib/koyomi.ts'
import { findPurposeDays, FUJOJU, isFujoju, PURPOSES, rangeDays, ROKUYO_COLS, ROKUYO_W, scorePurposeDay, SENJITSU_COLS, SENJITSU_W } from '../src/lib/purpose.ts'

// 仕様書 4節の表(列順: 大安 友引 先勝 先負 赤口 仏滅)を別に書き写したもの
const SPEC_ROKUYO = {
  contract: [2, 1, 1, 0, -1, -2], marriage: [2, 2, 1, 0, -1, -2], move: [2, 1, 1, 0, -1, -2], car: [2, 1, 1, 0, -1, -2],
  wallet: [1, 0, 0, 0, 0, -1], travel: [1, 1, 1, 0, 0, -1], love: [1, 2, 0, 0, -1, -1],
}
// 列順: 天赦日 一粒万倍日 寅の日 巳の日 己巳の日
const SPEC_SENJITSU = {
  contract: [3, 2, 1, 1, 1], marriage: [3, 2, -1, 0, 0], move: [3, 1, 0, 0, 0], car: [3, 2, 1, 1, 1],
  wallet: [3, 2, 2, 2, 3], travel: [3, 1, 2, 0, 0], love: [3, 1, 0, 0, 0],
}

test('点数表が仕様書と一致する(六曜 7×6、選日 7×5)', () => {
  assert.deepEqual(ROKUYO_COLS, ['大安', '友引', '先勝', '先負', '赤口', '仏滅'])
  assert.deepEqual(SENJITSU_COLS, ['天赦日', '一粒万倍日', '寅の日', '巳の日', '己巳の日'])
  assert.deepEqual([...PURPOSES].sort(), Object.keys(SPEC_ROKUYO).sort())
  for (const p of PURPOSES) {
    assert.deepEqual(ROKUYO_W[p], SPEC_ROKUYO[p], `六曜 ${p}`)
    assert.deepEqual(SENJITSU_W[p], SPEC_SENJITSU[p], `選日 ${p}`)
  }
})

test('不成就日の表: 12か月×4日、各月4日、閏月は適用しない', () => {
  assert.equal(Object.keys(FUJOJU).length, 12)
  for (const m of Object.keys(FUJOJU)) assert.equal(FUJOJU[m].length, 4)
  const fake = (month, day, isLeapMonth) => ({ lunar: { month, day, isLeapMonth } })
  for (const [m, ds] of Object.entries(FUJOJU)) {
    for (let d = 1; d <= 30; d++) {
      assert.equal(isFujoju(fake(+m, d, false)), ds.includes(d))
      assert.equal(isFujoju(fake(+m, d, true)), false)
    }
  }
})

test('手計算: 2026-12-27(乙亥・大安・一粒万倍日)の点数', () => {
  const d = getDayInfo(2026, 12, 27)
  assert.equal(d.dayPillar, '乙亥')
  assert.equal(d.rokuyo, '大安')
  assert.deepEqual(d.senjitsu, ['一粒万倍日'])
  const fj = isFujoju(d) ? -3 : 0
  // 契約: 大安+2 + 一粒万倍日+2 / 財布: 大安+1 + 一粒万倍日+2 / 旅行: 大安+1 + 一粒万倍日+1
  assert.equal(scorePurposeDay(d, 'contract').score, 4 + fj)
  assert.equal(scorePurposeDay(d, 'wallet').score, 3 + fj)
  assert.equal(scorePurposeDay(d, 'travel').score, 2)
})

test('手計算: 天赦日の日は全目的で+3が入る', () => {
  const days = rangeDays('d60', { year: 2026, month: 1, day: 1 }).concat(rangeDays('d60', { year: 2026, month: 3, day: 2 }), rangeDays('d60', { year: 2026, month: 5, day: 1 }))
  const t = days.find((d) => d.senjitsu.includes('天赦日'))
  assert.ok(t, '天赦日が見つかる')
  for (const p of PURPOSES) {
    const r = scorePurposeDay(t, p)
    assert.equal(r.parts.find((x) => x.key === '天赦日').v, 3, p)
  }
})

test('己巳の日は巳の日と重ねて数えない', () => {
  const days = rangeDays('d60', { year: 2026, month: 1, day: 1 }).concat(...[3, 5, 7, 9, 11].map((m) => rangeDays('d60', { year: 2026, month: m, day: 1 })))
  const t = days.find((d) => d.senjitsu.includes('己巳の日'))
  assert.ok(t)
  const r = scorePurposeDay(t, 'wallet')
  assert.equal(r.parts.filter((x) => x.key === '巳の日').length, 0)
  assert.equal(r.parts.find((x) => x.key === '己巳の日').v, 3)
})

test('個人モード: 日支と冲の日は点数に関わらず推薦されない(全目的・全日)', () => {
  const p = getPillars({ year: 1990, month: 5, day: 15, hour: 12, minute: 0, longitude: 139.69 }) // 日支 辰
  const days = [1, 3, 5, 7, 9, 11].flatMap((m) => rangeDays('d60', { year: 2027, month: m, day: 1 }))
  let n = 0
  for (const purpose of PURPOSES) {
    const { recommended } = findPurposeDays(purpose, days, { p })
    for (const x of recommended) assert.notEqual(x.day.dayPillar[1], '戌', `${purpose} ${x.day.month}/${x.day.day}`) // 辰の冲は戌
    for (const d of days) {
      const r = scorePurposeDay(d, purpose, p)
      if (d.dayPillar[1] === '戌') { assert.equal(r.excluded, true); assert.equal(r.tier, null); n++ }
    }
  }
  assert.ok(n > 50)
})

test('同じ条件なら仏滅が大安より高くならない・過去の日は出ない・件数と順序', () => {
  const today = { year: 2027, month: 3, day: 10 }
  for (const purpose of PURPOSES) {
    assert.ok(ROKUYO_W[purpose][5] <= ROKUYO_W[purpose][0], purpose)
    const { recommended, avoid } = findPurposeDays(purpose, rangeDays('d60', today), { today })
    assert.ok(recommended.length <= 5 && avoid.length <= 3)
    for (const x of [...recommended, ...avoid]) assert.ok(x.day.year * 10000 + x.day.month * 100 + x.day.day >= 20270310)
    for (let i = 1; i < recommended.length; i++) assert.ok(recommended[i - 1].score >= recommended[i].score)
    for (const x of recommended) assert.ok(x.score >= 3)
    for (const x of avoid) assert.ok(x.score <= -2)
  }
})

test('等級の境界: 5以上=best、3〜4=good、2以下=なし、-2以下=避けたい日', () => {
  const days = [2026, 2027].flatMap((y) => [1, 4, 7, 10].flatMap((m) => rangeDays('d60', { year: y, month: m, day: 1 })))
  const seen = new Set()
  for (const purpose of PURPOSES) {
    for (const d of days) {
      const r = scorePurposeDay(d, purpose)
      assert.equal(r.tier, r.score >= 5 ? 'best' : r.score >= 3 ? 'good' : null)
      assert.equal(r.avoid, r.score <= -2)
      seen.add(r.tier)
    }
  }
  assert.ok(seen.has('best') && seen.has('good') && seen.has(null))
})

test('要日フィルタ(土日/平日)と旅行は不成就日を適用しない', () => {
  const days = rangeDays('d60', { year: 2027, month: 3, day: 1 })
  const we = findPurposeDays('contract', days, { week: 'weekend' })
  for (const x of we.recommended) assert.ok(x.day.weekday === 0 || x.day.weekday === 6)
  const wd = findPurposeDays('contract', days, { week: 'weekday' })
  for (const x of wd.recommended) assert.ok(x.day.weekday >= 1 && x.day.weekday <= 5)
  const f = days.find((d) => isFujoju(d))
  assert.ok(f)
  assert.equal(scorePurposeDay(f, 'travel').parts.some((x) => x.kind === 'fujoju'), false)
  assert.equal(scorePurposeDay(f, 'contract').parts.some((x) => x.kind === 'fujoju'), true)
})
