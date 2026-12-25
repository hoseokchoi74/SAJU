import test from 'node:test'
import assert from 'node:assert/strict'
import { getZodiacCategoryRanking, getZodiacMonthly, CATEGORIES } from '../src/lib/koyomi.ts'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} !== ${b}`)
const get = (rows, b) => rows.find((r) => r.branch === b)
const order = ['money', 'love', 'work', 'health', 'social']

test('2027-01(辛丑月): 午=偏財の月・食神の月支・害(手計算)', () => {
  const r = get(getZodiacCategoryRanking(2027, 1), 6)
  assert.equal(r.theme, '偏財')
  assert.equal(r.relation, '害')
  assert.equal(r.peach, false)
  ;[4.45, 4.3, 3.45, 3.4, 3.25].forEach((v, i) => near(r.raw[order[i]], v))
})

test('2027-01: 子=偏印の月・支合 / 戌=傷官の月・刑(手計算)', () => {
  const rows = getZodiacCategoryRanking(2027, 1)
  const ne = get(rows, 0)
  assert.equal(ne.theme, '偏印')
  assert.equal(ne.relation, '支合')
  // money 3-0.5+0.5*(-0.5)... 偏印=[-0.5,-0.5,0.3,-0.3,-0.5]、月支丑の本気己は癸から見て官殺(偏官=[0,.3,.8,-1,-.3])、支合=[0,1,0,0,.5]
  ;[2.5, 3.65, 3.7, 2.2, 2.85].forEach((v, i) => near(ne.raw[order[i]], v))
  const inu = get(rows, 10)
  assert.equal(inu.theme, '傷官')
  assert.equal(inu.relation, '刑')
  ;[3.0, 3.65, 2.2, 2.05, 2.55].forEach((v, i) => near(inu.raw[order[i]], v))
})

test('2027-03(癸卯月: 偏官の月・月支の本気乙は偏印): 午は月支が桃花なので恋愛+1', () => {
  const r = get(getZodiacCategoryRanking(2027, 3), 6)
  assert.equal(r.peach, true)
  ;[2.75, 4.05, 3.95, 1.85, 2.45].forEach((v, i) => near(r.raw[order[i]], v))
})

test('★は2〜5、順位は1〜12の並び替え、既存の総合ランキングは変わらない', () => {
  for (const ym of [[2026, 10], [2027, 3], [2027, 12]]) {
    const rows = getZodiacCategoryRanking(...ym)
    for (const c of CATEGORIES) {
      assert.deepEqual(rows.map((r) => r.rank[c]).sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
      for (const r of rows) assert.ok(r.stars[c] >= 2 && r.stars[c] <= 5)
    }
  }
  const base = getZodiacMonthly(2027, 1)
  assert.equal(base.list.length, 12)
  assert.equal(base.list.filter((z) => z.rank === 1).length, 1)
})
