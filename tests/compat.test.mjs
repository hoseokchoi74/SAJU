import test from 'node:test'
import assert from 'node:assert/strict'
import { compat, isStemHap, STEM_HAP, countsNoHour } from '../src/lib/compat.ts'
import { getPillars } from '../src/lib/koyomi.ts'

const P = (year, month, day) => ({ year, month, day, hour: null, dayMaster: day[0], dayMasterElement: '木' })

test('天干合: 5組だけが合(順序は問わない)', () => {
  for (const [a, b] of STEM_HAP) {
    assert.ok(isStemHap(a, b))
    assert.ok(isStemHap(b, a))
  }
  assert.equal(STEM_HAP.length, 5)
  assert.ok(!isStemHap('甲', '乙'))
  assert.ok(!isStemHap('甲', '甲'))
  assert.ok(!isStemHap('甲', '庚'))
})

test('手計算: 丁卯日(庚午年) × 壬子日(丁丑年)', () => {
  const A = P('庚午', '辛巳', '丁卯')
  const B = P('丁丑', '壬寅', '壬子')
  const r = compat(A, B)
  assert.equal(r.basis.heart.hap, true)
  assert.equal(r.basis.heart.godAB, '正官')
  assert.equal(r.basis.heart.godBA, '正財')
  assert.equal(r.factors.heart.raw, 5.5) // 3 + 合2 + (0 + 1)/2
  assert.equal(r.factors.heart.stars, 5)
  assert.equal(r.basis.life.relation, '刑') // 卯子
  assert.equal(r.factors.life.stars, 2)
  assert.equal(r.basis.value.relation, '害') // 午丑
  assert.equal(r.factors.value.stars, 2)
  // 五行: Aは土が0、Bは金が0。Bの金は…Aが2つ持つので+1。Aに少ない土はBに1つだけ
  assert.deepEqual(r.basis.balance.aNeeds, { element: '土', count: 1 })
  assert.deepEqual(r.basis.balance.bNeeds, { element: '金', count: 2 })
  assert.equal(r.basis.balance.crowded, null)
  assert.equal(r.factors.balance.stars, 4)
  // 桃花: Aの午はBの桃花(巳酉丑→午)、Bの子はAの桃花(亥卯未→子)
  assert.equal(r.basis.charm.aToB, true)
  assert.equal(r.basis.charm.bToA, true)
  assert.equal(r.factors.charm.stars, 5)
  assert.equal(r.total.work, 3) // (5+2+2+4)/4 = 3.25
  assert.equal(r.total.love, 4) // (5+2+2+4+5)/5 = 3.6
})

test('十二支の関係の加減点(日支): 支合5・三合5・比和4・平3・害2・刑2・冲2', () => {
  const base = P('庚午', '辛巳', '甲子')
  const cases = { 丑: ['支合', 5], 辰: ['三合', 5], 子: ['比和', 4], 寅: ['平', 3], 未: ['害', 2], 卯: ['刑', 2], 午: ['冲', 2] }
  for (const [b, [rel, stars]] of Object.entries(cases)) {
    const r = compat(base, P('庚午', '辛巳', '乙' + b))
    assert.equal(r.basis.life.relation, rel, b)
    assert.equal(r.factors.life.stars, stars, b)
  }
})

test('日干: 同じ五行は+1、偏官・傷官の緊張は−1(双方向平均)', () => {
  const same = compat(P('庚午', '辛巳', '甲子'), P('庚午', '辛巳', '乙丑'))
  assert.equal(same.basis.heart.same, true)
  assert.equal(same.factors.heart.raw, 4)
  const tense = compat(P('庚午', '辛巳', '甲子'), P('庚午', '辛巳', '庚午'))
  assert.equal(tense.basis.heart.godAB, '偏官')
  assert.equal(tense.factors.heart.raw, 2.5)
  assert.equal(tense.factors.heart.stars, 3)
})

test('五行の偏り: 同じ五行が両方3つ以上なら−0.5', () => {
  const A = P('丙午', '丁巳', '丙寅') // 火が多い(丙午丁巳丙→火5)
  const B = P('丙午', '丁巳', '丁卯')
  const r = compat(A, B)
  assert.equal(r.basis.balance.crowded, '火')
})

test('対称性: AとBを入れ替えても要素の点数・総合は同じ', () => {
  const people = [
    getPillars({ year: 1990, month: 5, day: 15, hour: 12, minute: 0, longitude: 139.7 }),
    getPillars({ year: 1985, month: 11, day: 3, longitude: 135.5 }),
    getPillars({ year: 2001, month: 2, day: 4, hour: 3, minute: 30, longitude: 130.4 }),
    getPillars({ year: 1978, month: 8, day: 21, longitude: 141.3 }),
  ]
  for (const a of people) for (const b of people) {
    const x = compat(a, b)
    const y = compat(b, a)
    for (const k of Object.keys(x.factors)) assert.equal(x.factors[k].raw, y.factors[k].raw, k)
    assert.deepEqual(x.total, y.total)
    for (const f of Object.values(x.factors)) assert.ok(f.stars >= 2 && f.stars <= 5)
  }
})

test('時柱は使わない: 時刻の有無で結果が変わらない', () => {
  const a1 = getPillars({ year: 1990, month: 5, day: 15, hour: 12, minute: 0, longitude: 135 })
  const a2 = getPillars({ year: 1990, month: 5, day: 15, longitude: 135 })
  const b = getPillars({ year: 1985, month: 11, day: 3, longitude: 135 })
  assert.deepEqual(compat(a1, b), compat(a2, b))
  assert.deepEqual(countsNoHour(a1), countsNoHour(a2))
})
