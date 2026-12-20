// 毎朝 7時台(日本時間)に Vercel Cron から呼ばれ、その日の文面があれば LINE公式アカウントの友だち全員に配信する。
// 文面はビルド時に作る line-messages.json(src/lib/notify.ts)。
//
// Vercel の環境変数:
//   LINE_CHANNEL_ACCESS_TOKEN … Messaging API のチャネルアクセストークン(長期)。未設定なら何も送らない
//   CRON_SECRET               … 他の Cron と共通
//
// 確認用: ?dry=1 は送らずに文面を返す。?date=2027-01-01 は dry=1 のときだけ指定できる。
import { createHash } from 'node:crypto'

const SITE = 'https://koyomisaju.com'

/** 同じ日の再実行で二重配信にならないように、日付から決まる再試行キー(UUID形式)を作る */
function retryKey(date) {
  const h = createHash('sha256').update(`koyomisaju-line-${date}`).digest('hex')
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`
}

export async function GET(request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return Response.json({ ok: false, error: 'CRON_SECRET が未設定' }, { status: 500 })
  if (request.headers.get('authorization') !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: 'unauthorized' }, { status: 401 })
  }

  const query = new URL(request.url, SITE).searchParams
  const dry = query.get('dry') === '1'
  const date = (dry && query.get('date')) || new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10)

  try {
    const res = await fetch(`${SITE}/line-messages.json`, { cache: 'no-store' })
    if (!res.ok) throw new Error(`line-messages.json: ${res.status}`)
    const text = (await res.json())[date]
    if (!text) return Response.json({ ok: true, date, sent: false, reason: '配信する日ではありません' })
    if (dry) return Response.json({ ok: true, date, sent: false, reason: 'dry run', text })

    const token = process.env.LINE_CHANNEL_ACCESS_TOKEN
    if (!token) return Response.json({ ok: true, date, sent: false, reason: 'LINE_CHANNEL_ACCESS_TOKEN が未設定' })

    const line = await fetch('https://api.line.me/v2/bot/message/broadcast', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
        'X-Line-Retry-Key': retryKey(date),
      },
      body: JSON.stringify({ messages: [{ type: 'text', text }] }),
    })
    const body = (await line.text()).slice(0, 200)
    console.log(`line-notify ${date}: ${line.status} ${body}`)
    // 409: 同じ再試行キーで受付済み
    const ok = line.ok || line.status === 409
    return Response.json({ ok, date, sent: line.ok, status: line.status, body }, { status: ok ? 200 : 502 })
  } catch (e) {
    console.error(`line-notify ${date}: ${e}`)
    return Response.json({ ok: false, date, error: String(e) }, { status: 502 })
  }
}
