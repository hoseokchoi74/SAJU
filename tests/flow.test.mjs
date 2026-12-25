import test from 'node:test'
import assert from 'node:assert/strict'
import { twelveStage, ageFromMinutes, getDaeun, currentDaeun, isForward, seunOf, seunPair, TWELVE_STAGES } from '../src/lib/flow.ts'
import { getPillars, BRANCHES, STEMS } from '../src/lib/koyomi.ts'

const stageOf = (stem, branch) => twelveStage(stem, branch)

test('十二運星: 甲(陽)は亥から順行、乙(陰)は午から逆行', () => {
  const kou = '亥子丑寅卯辰巳午未申酉戌'
  const otsu = '午巳辰卯寅丑子亥戌酉申未'
  TWELVE_STAGES.forEach((s, i) => {
    assert.equal(stageOf('甲', kou[i]), s)
    assert.equal(stageOf('乙', otsu[i]), s)
  })
})

test('十二運星: 臨官・帝旺・墓・絶の支(十干すべて)', () => {
  const lin = { 甲: '寅', 乙: '卯', 丙: '巳', 丁: '午', 戊: '巳', 己: '午', 庚: '申', 辛: '酉', 壬: '亥', 癸: '子' }
  const wang = { 甲: '卯', 乙: '寅', 丙: '午', 丁: '巳', 戊: '午', 己: '巳', 庚: '酉', 辛: '申', 壬: '子', 癸: '亥' }
  const bo = { 甲: '未', 乙: '戌', 丙: '戌', 丁: '丑', 戊: '戌', 己: '丑', 庚: '丑', 辛: '辰', 壬: '辰', 癸: '未' }
  const zetsu = { 甲: '申', 乙: '酉', 丙: '亥', 丁: '子', 戊: '亥', 己: '子', 庚: '寅', 辛: '卯', 壬: '巳', 癸: '午' }
  for (const s of STEMS) {
    assert.equal(stageOf(s, lin[s]), '臨官', s + '臨官')
    assert.equal(stageOf(s, wang[s]), '帝旺', s + '帝旺')
    assert.equal(stageOf(s, bo[s]), '墓', s + '墓')
    assert.equal(stageOf(s, zetsu[s]), '絶', s + '絶')
  }
})

test('大運の順逆: 陽男・陰女は順行、陰男・陽女は逆行', () => {
  assert.equal(isForward('庚', 'M'), true)
  assert.equal(isForward('庚', 'F'), false)
  assert.equal(isForward('乙', 'M'), false)
  assert.equal(isForward('乙', 'F'), true)
})

test('開始年齢の換算: 3日=1年、1日=4か月(日以下は捨てる)', () => {
  assert.deepEqual(ageFromMinutes(4320), { years: 1, months: 0 })
  assert.deepEqual(ageFromMinutes(4319), { years: 0, months: 11 })
  assert.deepEqual(ageFromMinutes(1440), { years: 0, months: 4 })
  assert.deepEqual(ageFromMinutes(360), { years: 0, months: 1 })
  assert.deepEqual(ageFromMinutes(359), { years: 0, months: 0 })
  assert.deepEqual(ageFromMinutes(4320 * 7 + 1440 + 10), { years: 7, months: 4 })
})

const mk = (y, m, d, h = 12) => {
  const b = { year: y, month: m, day: d, hour: h, minute: 0, longitude: 135 }
  return { b, p: getPillars(b) }
}

test('大運: 1990-05-15 庚午年・辛巳月(陽年)', () => {
  const { b, p } = mk(1990, 5, 15)
  assert.equal(p.year, '庚午')
  assert.equal(p.month, '辛巳')
  const m = getDaeun(p, b, 'M') // 順行: 次の節=芒種(6月上旬)まで約3週間 → 7歳前後
  assert.equal(m.forward, true)
  assert.deepEqual(m.list.slice(0, 3).map((d) => d.pillar), ['壬午', '癸未', '甲申'])
  assert.equal(m.first.years, 7)
  const f = getDaeun(p, b, 'F') // 逆行: 直前の節=立夏(5/5前後)から約10日 → 3歳前後
  assert.equal(f.forward, false)
  assert.deepEqual(f.list.slice(0, 3).map((d) => d.pillar), ['庚辰', '己卯', '戊寅'])
  assert.equal(f.first.years, 3)
  assert.equal(m.list.length, 8)
})

test('大運: 1985-05-15 乙丑年・辛巳月(陰年)', () => {
  const { b, p } = mk(1985, 5, 15)
  assert.equal(p.year, '乙丑')
  assert.equal(p.month, '辛巳')
  const m = getDaeun(p, b, 'M') // 陰男は逆行
  assert.equal(m.forward, false)
  assert.equal(m.list[0].pillar, '庚辰')
  const f = getDaeun(p, b, 'F') // 陰女は順行
  assert.equal(f.forward, true)
  assert.equal(f.list[0].pillar, '壬午')
  assert.equal(f.first.years, 7)
})

test('大運: 開始日は出生日に開始年齢を足した日、現在の大運の判定', () => {
  const { b, p } = mk(1990, 5, 15)
  const m = getDaeun(p, b, 'M')
  const s0 = m.list[0].start
  assert.equal(s0.year, 1990 + m.first.years + Math.floor((4 + m.first.months) / 12))
  assert.equal(currentDaeun(m, { year: 1995, month: 1, day: 1 }), -1)
  assert.equal(currentDaeun(m, { year: 2026, month: 12, day: 25 }), 2) // 36歳: 開始 7歳→17→27→37 なので3番目(27歳〜)
})

test('歳運: 庚辰日主 × 2027(丁未)と立春をまたぐ年', () => {
  const p = { dayMaster: '庚', day: '庚辰' }
  const s = seunOf(p, 2027)
  assert.equal(s.pillar, '丁未')
  assert.equal(s.god, '正官')
  assert.equal(s.stage, '冠帯')
  assert.equal(s.relation, '平')
  assert.equal(seunOf(p, 2026).pillar, '丙午')
  assert.equal(seunOf(p, 2026).stage, '沐浴')
  // 2027-01-10(日本時間)はまだ2026年(丙午)、2027-02-10 は2027年
  const jst = (y, m, d) => Date.UTC(y, m - 1, d, 12) - 9 * 3600000
  assert.deepEqual(seunPair(p, jst(2027, 1, 10)).map((x) => x.year), [2026, 2027])
  assert.deepEqual(seunPair(p, jst(2027, 2, 10)).map((x) => x.year), [2027, 2028])
})
