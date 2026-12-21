// 日付の扱い(P0-1): すべて日本時間(JST, UTC+9)。サーバー・ブラウザのタイムゾーンに依存しないこと。
import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { jstDay, todayJst } from '../src/lib/jst.ts'

const utc = (s) => Date.parse(s + 'Z')

test('JST 23:59 → 00:01 で日付が変わる', () => {
  assert.equal(jstDay(utc('2026-12-21T14:59:59')), '2026-12-21')
  assert.equal(jstDay(utc('2026-12-21T15:00:00')), '2026-12-22')
  assert.deepEqual(todayJst(utc('2026-12-21T14:59:59')), { year: 2026, month: 12, day: 21 })
  assert.deepEqual(todayJst(utc('2026-12-21T15:00:01')), { year: 2026, month: 12, day: 22 })
})

test('日本の朝(UTC では前日)でも日本の日付になる — 本番で起きた 12/21 → 12/20 の不具合', () => {
  const buildAt = utc('2026-12-20T22:41:00') // 12/21 07:41 JST
  assert.equal(buildAt.toString().length > 0 && new Date(buildAt).toISOString().slice(0, 10), '2026-12-20') // UTC の日付はこうなる
  assert.equal(jstDay(buildAt), '2026-12-21')
  assert.equal(todayJst(buildAt).day, 21)
})

test('月末・月初・年末・年始・うるう日', () => {
  const cases = [
    ['2026-01-31T14:59:59', '2026-01-31'], ['2026-01-31T15:00:00', '2026-02-01'],
    ['2026-02-28T15:00:00', '2026-03-01'], ['2028-02-28T15:00:00', '2028-02-29'], ['2028-02-29T15:00:00', '2028-03-01'],
    ['2026-04-30T15:00:00', '2026-05-01'], ['2026-12-31T14:59:59', '2026-12-31'],
    ['2026-12-31T15:00:00', '2027-01-01'], ['2027-01-01T00:00:00', '2027-01-01'],
  ]
  for (const [at, expected] of cases) {
    assert.equal(jstDay(utc(at)), expected, at)
    const t = todayJst(utc(at))
    assert.equal(`${t.year}-${String(t.month).padStart(2, '0')}-${String(t.day).padStart(2, '0')}`, expected, at)
  }
})

test('実行環境のタイムゾーンに依存しない', async () => {
  const { execFileSync } = await import('node:child_process')
  const run = (tz) =>
    execFileSync(process.execPath, ['--input-type=module', '-e', `import { jstDay, todayJst } from './src/lib/jst.ts'; console.log(jstDay(Date.parse('2026-12-31T15:00:00Z')), JSON.stringify(todayJst(Date.parse('2026-12-31T15:00:00Z'))))`], { env: { ...process.env, TZ: tz }, encoding: 'utf8' }).trim()
  const base = run('Asia/Tokyo')
  for (const tz of ['UTC', 'America/Los_Angeles', 'Asia/Seoul', 'Pacific/Kiritimati']) assert.equal(run(tz), base, tz)
})

test('ソースに UTC 日付の直書きが残っていない(最終更新・sitemap・llms)', () => {
  const read = (f) => readFileSync(new URL(f, import.meta.url), 'utf8')
  assert.ok(!/__BUILD_DATE__\.slice/.test(read('../src/seo.ts')))
  assert.ok(!/toISOString\(\)\.slice\(0, 10\)/.test(read('../scripts/prerender.mjs')))
  assert.ok(/BUILD_DAY/.test(read('../scripts/prerender.mjs')))
  // 画面のコードが端末のローカル日付(new Date().getDate() など)で「今日」を決めていない
  for (const f of readdirSync(new URL('../src/components', import.meta.url)).concat(readdirSync(new URL('../src/pages', import.meta.url))))
    assert.ok(!/new Date\(\)\.(getFullYear|getMonth|getDate)/.test(read(`../src/${f.includes('Page') ? 'pages' : 'components'}/${f}`)), f)
})
