// 配信後の点検。運営サイトの主要URLが正しく出ているかを確認する。
//   node scripts/check-prod.mjs [https://koyomisaju.com]
const SITE = (process.argv[2] || 'https://koyomisaju.com').replace(/\/$/, '')
const fails = []
const ok = (cond, msg) => {
  console.log(`${cond ? 'OK  ' : 'FAIL'} ${msg}`)
  if (!cond) fails.push(msg)
}
const get = async (p) => {
  const r = await fetch(SITE + p, { redirect: 'manual' })
  return { status: r.status, text: await r.text() }
}

const sm = await get('/sitemap.xml')
const urls = [...sm.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].replace(SITE, ''))
ok(sm.status === 200 && urls.length > 200, `sitemap.xml ${sm.status}, ${urls.length} URLs`)

const must = ['/', '/about', '/aisho', '/privacy', '/terms', '/unsei/2027', '/kichijitsu/2027', '/rokuyo/2027']
for (const p of must) ok(urls.includes(p) || p === '/', `sitemap に ${p}`)

// 全ページを順に確認(200・title・canonical・noindex なし)
let n = 0
for (const p of urls) {
  const r = await get(p === '' ? '/' : p)
  const title = /<title>([^<]+)<\/title>/.exec(r.text)?.[1]
  const canon = /<link rel="canonical" href="([^"]+)"/.exec(r.text)?.[1]
  const bad = []
  if (r.status !== 200) bad.push(`HTTP ${r.status}`)
  if (!title) bad.push('title なし')
  if (!canon) bad.push('canonical なし')
  if (/noindex/i.test(r.text)) bad.push('noindex')
  if (bad.length) ok(false, `${p}: ${bad.join(', ')}`)
  n++
}
ok(!fails.length, `${n} ページを確認`)

for (const p of ['/robots.txt', '/llms.txt', '/og.jpg']) {
  const r = await fetch(SITE + p)
  ok(r.status === 200, `${p} ${r.status}`)
}
const rb = await get('/robots.txt')
ok(/Sitemap:/i.test(rb.text) && !/Disallow:\s*\/\s*$/m.test(rb.text), 'robots.txt: Sitemap あり・全面禁止でない')

const miss = await fetch(SITE + '/__no_such_page__')
ok(miss.status === 404, `存在しないURLは 404 (${miss.status})`)

console.log(fails.length ? `\n失敗 ${fails.length} 件` : '\nすべて OK')
process.exit(fails.length ? 1 : 0)
