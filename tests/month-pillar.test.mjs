import test from 'node:test'
import assert from 'node:assert/strict'
import { getDayInfo, getPillars, monthPillarOfDay, setsuTimeOfDay, BRANCHES, STEMS } from '../src/lib/koyomi.ts'
import { setsuBranchOfDate } from '../src/lib/sekki.ts'

test('節入り日は丸ごと新しい月(旧: 万歳暦で前月のままだった日)', () => {
  const cases = [
    ['2026-01-05', '己丑'], ['2026-03-05', '辛卯'], ['2026-05-05', '癸巳'], ['2026-08-07', '丙申'],
    ['2026-09-07', '丁酉'], ['2026-11-07', '己亥'], ['2027-01-05', '辛丑'],
  ]
  for (const [d, want] of cases) {
    const [y, m, dd] = d.split('-').map(Number)
    assert.equal(getDayInfo(y, m, dd).monthPillar, want, d)
  }
})

test('2024〜2028の全日で月支が選日と同じ節月、月干が五虎遁と一致', () => {
  for (let y = 2024; y <= 2028; y++)
    for (let m = 1; m <= 12; m++)
      for (let d = 1; d <= new Date(y, m, 0).getDate(); d++) {
        const mp = getDayInfo(y, m, d).monthPillar
        assert.equal(mp[1], setsuBranchOfDate(y, m, d), `${y}-${m}-${d} 月支`)
        // 節入りの翌日(終日その月)は個人の命式(正午)とも一致する
        const noon = getPillars({ year: y, month: m, day: d, hour: 12, minute: 0, longitude: 135 }).month
        if (setsuTimeOfDay(y, m, d) === undefined) assert.equal(mp, noon, `${y}-${m}-${d} 正午の命式`)
      }
})

test('節入り日でない日は従来の表示と同じ', () => {
  assert.equal(getDayInfo(2026, 12, 25).monthPillar, '庚子')
  assert.equal(monthPillarOfDay(2027, 3, 15), '癸卯')
})

test('節入り時刻は節入り日だけに付く(日本時間 HH:MM)', () => {
  assert.equal(setsuTimeOfDay(2026, 1, 5), '17:23')
  assert.equal(setsuTimeOfDay(2026, 1, 6), undefined)
  assert.equal(getDayInfo(2026, 10, 8).setsuTime, '15:29')
  assert.equal(getDayInfo(2026, 10, 9).setsuTime, undefined)
})
