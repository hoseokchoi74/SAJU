import assert from 'node:assert/strict'
import { test } from 'node:test'
import { GET } from '../api/line-notify.js'
import { todayJst } from '../src/lib/jst.ts'
import { getMonthDays } from '../src/lib/koyomi.ts'
import { messageFor, messageSchedule } from '../src/lib/notify.ts'

test('日本時間の「今日」', () => {
  assert.deepEqual(todayJst(Date.parse('2026-12-31T14:59:59Z')), { year: 2026, month: 12, day: 31 })
  assert.deepEqual(todayJst(Date.parse('2026-12-31T15:00:00Z')), { year: 2027, month: 1, day: 1 })
})

test('配信日は毎月1日と最強開運日だけ', () => {
  const schedule = messageSchedule({ year: 2027, month: 1, day: 1 }, 365)
  const expected = []
  for (let m = 1; m <= 12; m++)
    for (const d of getMonthDays(2027, m))
      if (d.day === 1 || d.luck === 'best')
        expected.push(`2027-${String(m).padStart(2, '0')}-${String(d.day).padStart(2, '0')}`)
  assert.deepEqual(Object.keys(schedule), expected)
  assert.match(schedule['2027-01-01'], /https:\/\/koyomisaju\.com\/unsei\/2027-01/)
  assert.ok(Object.values(schedule).every((t) => t.length <= 5000))
  assert.equal(messageFor(2027, 1, 1), schedule['2027-01-01'])
})

/** fetch を差し替えて API を呼ぶ。LINE への実通信はしない */
async function call(t, { url = '/api/line-notify', token, auth = 'Bearer s', date = '2027-01-01', lineStatus = 200 } = {}) {
  const sent = []
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse(`${date}T07:00:00+09:00`) })
  t.mock.method(globalThis, 'fetch', async (input, init) => {
    if (String(input).endsWith('/line-messages.json')) return Response.json({ '2027-01-01': 'hello' })
    sent.push({ input, init })
    return new Response('{}', { status: lineStatus })
  })
  process.env.CRON_SECRET = 's'
  if (token) process.env.LINE_CHANNEL_ACCESS_TOKEN = token
  else delete process.env.LINE_CHANNEL_ACCESS_TOKEN
  const res = await GET(new Request(`https://koyomisaju.com${url}`, { headers: { authorization: auth } }))
  return { status: res.status, body: await res.json(), sent }
}

test('認証がなければ送らない', async (t) => {
  const r = await call(t, { token: 'x', auth: 'Bearer wrong' })
  assert.equal(r.status, 401)
  assert.equal(r.sent.length, 0)
})

test('トークン未設定・dry run・配信日でない日は送らない', async (t) => {
  for (const opt of [{}, { token: 'x', url: '/api/line-notify?dry=1' }, { token: 'x', date: '2027-01-02' }]) {
    await t.test(JSON.stringify(opt), async (t) => {
      const r = await call(t, opt)
      assert.equal(r.body.sent, false)
      assert.equal(r.sent.length, 0)
    })
  }
})

test('配信日は一斉配信し、同じ日は同じ再試行キーになる', async (t) => {
  const keys = []
  for (const lineStatus of [200, 409]) {
    await t.test(String(lineStatus), async (t) => {
      const r = await call(t, { token: 'x', lineStatus })
      assert.equal(r.status, 200)
      assert.equal(r.sent.length, 1)
      assert.equal(JSON.parse(r.sent[0].init.body).messages[0].text, 'hello')
      keys.push(r.sent[0].init.headers['X-Line-Retry-Key'])
    })
  }
  assert.equal(keys[0], keys[1])
  assert.match(keys[0], /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/)
})
