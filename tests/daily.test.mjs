// 個人の今日の運勢(P1-4): 月運と同じ日別点数規則の再利用が崩れていないことを確認する。
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CATEGORIES, dayScoreDetail, getDayInfo, getMonthDays, getPersonalDaily, getPersonalMonthly, getPillars } from '../src/lib/koyomi.ts'

const person = (y, m, d) => getPillars({ year: y, month: m, day: d, hour: 12, minute: 0, longitude: 139.69 })
const near = (a, b) => Math.abs(a - b) < 1e-9

test('手計算の事例: 庚辰日主 × 2026-12-24(壬申・友引)', () => {
  const p = person(1990, 5, 15)
  assert.equal(p.day, '庚辰')
  const { s, parts } = dayScoreDetail(p, getDayInfo(2026, 12, 24))
  // 食神[.5,1,.3,.8,.5] + 本気 庚=比肩[-.5,0,.3,.5,.5]×0.5 + 三合[0,.5,0,0,.8] + 友引[0,.3,0,0,.3]
  ;[0.25, 1.8, 0.45, 1.05, 1.85].forEach((v, i) => assert.ok(near(s[i], v), `s[${i}]=${s[i]}`))
  assert.deepEqual(parts.map((x) => `${x.kind}:${x.key}`), ['god:食神', 'relation:三合', 'rokuyo:友引'])
  const d = getPersonalDaily(p, 2026, 12, 24)
  assert.deepEqual(d.scores, { money: 3, love: 5, work: 3, health: 4, social: 5 })
  assert.equal(d.overall, 5)
  assert.equal(d.topPart.key, '食神')
  assert.equal(d.cautionPart, null)
  assert.equal(d.cautionCategory, null)
})

test('手計算の事例: 同じ人 × 2026-12-26(甲戌・仏滅、辰戌冲)', () => {
  const p = person(1990, 5, 15)
  const { s } = dayScoreDetail(p, getDayInfo(2026, 12, 26))
  // 偏財[1.2,.8,.3,0,.8] + 偏印[-.5,-.5,.3,-.3,-.5]×0.5 + 冲[0,-1,-.3,-.8,0] + 仏滅 -0.3
  ;[0.65, -0.75, -0.15, -1.25, 0.25].forEach((v, i) => assert.ok(near(s[i], v), `s[${i}]=${s[i]}`))
  const d = getPersonalDaily(p, 2026, 12, 26)
  assert.deepEqual(d.scores, { money: 4, love: 2, work: 3, health: 2, social: 3 })
  assert.equal(d.cautionCategory, 'health') // ★同点なら素点が低い方
  assert.equal(d.cautionPart.key, '冲')
  assert.ok(d.overall >= 2)
})

test('内訳(parts)の合計は点数 s と一致する(5分野・複数人・数百日)', () => {
  for (const [y, m, dd] of [[1990, 5, 15], [1984, 2, 4], [2001, 11, 30], [1975, 8, 8]]) {
    const p = person(y, m, dd)
    for (const mo of [1, 4, 7, 10, 12]) {
      for (const d of getMonthDays(2026, mo)) {
        const { s, parts } = dayScoreDetail(p, d)
        for (let i = 0; i < 5; i++) assert.ok(near(parts.reduce((a, x) => a + x.effect[i], 0), s[i]), `${y}-${m}-${dd} ${d.month}/${d.day} cat${i}`)
      }
    }
  }
})

test('月運の「良い日・注意日」と日別点数が矛盾しない(上位3日・下位2日が一致)', () => {
  for (const [y, m, dd] of [[1990, 5, 15], [1984, 2, 4], [2001, 11, 30], [1975, 8, 8]]) {
    const p = person(y, m, dd)
    for (const mo of [3, 9, 12]) {
      const month = getPersonalMonthly(p, 2026, mo)
      const days = getMonthDays(2026, mo)
      const sc = days.map((d) => ({ day: d.day, s: dayScoreDetail(p, d).s }))
      CATEGORIES.forEach((c, i) => {
        const by = [...sc].sort((a, b) => b.s[i] - a.s[i] || a.day - b.day)
        const good = by.slice(0, 3).map((x) => x.day).sort((a, b) => a - b)
        assert.deepEqual(month.days[c].good, good, `${y}-${m}-${dd} ${mo}月 ${c}`)
        // 良い日の日別★は、注意日の日別★以上
        const star = (day) => getPersonalDaily(p, 2026, mo, day).scores[c]
        const gMin = Math.min(...month.days[c].good.map(star))
        const cMax = Math.max(...month.days[c].caution.map(star))
        assert.ok(gMin >= cMax, `${y}-${m}-${dd} ${mo}月 ${c}: good★${gMin} < caution★${cMax}`)
      })
    }
  }
})

test('総合運は★2以上、各分野は★1〜5、注意分野は★2以下のときだけ', () => {
  const p = person(1990, 5, 15)
  for (const d of getMonthDays(2026, 12)) {
    const r = getPersonalDaily(p, 2026, 12, d.day)
    assert.ok(r.overall >= 2 && r.overall <= 5)
    for (const c of CATEGORIES) assert.ok(r.scores[c] >= 1 && r.scores[c] <= 5)
    if (r.cautionCategory) assert.ok(r.scores[r.cautionCategory] <= 2)
    if (r.topPart) assert.ok(r.topPart.effect.reduce((a, b) => a + b, 0) > 0)
    if (r.cautionPart) assert.ok(r.cautionPart.effect.reduce((a, b) => a + b, 0) < 0)
  }
})
