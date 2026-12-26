// ビルド後に全ページを静的HTMLとして書き出し、sitemap.xml・llms.txt を生成する。
// 実行: npm run build(vite build → vite build --ssr → このスクリプト)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const dist = join(root, 'dist')
const ssr = await import(pathToFileURL(join(root, 'dist-ssr', 'entry-server.js')).href)
const { render, staticRoutes, pathOf, metaOf, SITE, jsonLdOf, llmsTxt, llmsFullTxt, BUILD_DAY, currentLinks, messageSchedule, todayJst } = ssr

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const template = readFileSync(join(dist, 'index.html'), 'utf8')

/** index.html のタイトル・説明・canonical・OGP をページごとに差し替える */
function applyMeta(html, meta) {
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${esc(meta.title)}</title>`],
    [/(<meta name="description" content=")[^"]*/, `$1${esc(meta.description)}`],
    [/(<link rel="canonical" href=")[^"]*/, `$1${meta.canonical}`],
    [/(<meta property="og:title" content=")[^"]*/, `$1${esc(meta.title)}`],
    [/(<meta property="og:description" content=")[^"]*/, `$1${esc(meta.description)}`],
    [/(<meta property="og:url" content=")[^"]*/, `$1${meta.canonical}`],
    [/(<meta name="twitter:title" content=")[^"]*/, `$1${esc(meta.title)}`],
    [/(<meta name="twitter:description" content=")[^"]*/, `$1${esc(meta.description)}`],
  ]
  for (const [re, rep] of swaps) {
    if (!re.test(html)) throw new Error(`index.html に ${re} が見つかりません`)
    html = html.replace(re, () => rep.replace('$1', html.match(re)[1]))
  }
  return html
}

/** 構造化データ(WebPage・パンくず・FAQPage)。</script> の混入を防ぐため < をエスケープ */
function jsonLdTags(route) {
  return jsonLdOf(route)
    .map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, '\\u003c')}</script>`)
    .join('\n    ')
}

const routes = staticRoutes()
for (const r of routes) {
  const path = pathOf(r)
  const body = render(path)
  const html = applyMeta(template, metaOf(r))
    .replace('</head>', () => `  ${jsonLdTags(r)}\n  </head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body}</div>`)
  if (!html.includes(body)) throw new Error(`#root への差し込みに失敗: ${path}`)
  // /kichijitsu/2026 → dist/kichijitsu/2026.html(vercel.json の cleanUrls で拡張子なしのURLになる)。トップは index.html
  const out = path === '/' ? join(dist, 'index.html') : join(dist, `${path}.html`)
  mkdirSync(dirname(out), { recursive: true })
  writeFileSync(out, html)
}

// sitemap.xml(事前レンダリングした全ページ)
const today = BUILD_DAY // 日本時間の日付(UTC だと日本の朝に前日になる)
const urls = routes.map((r) => ({
  loc: r.page === 'home' ? `${SITE}/` : SITE + pathOf(r),
  changefreq: r.page === 'home' ? 'daily' : r.page === 'kichijitsu' || r.page === 'rokuyo' || r.page === 'about' || r.page === 'privacy' || r.page === 'terms' ? 'monthly' : 'weekly',
  priority: r.page === 'home' ? '1.0' : r.page === 'eto' ? '0.6' : '0.8',
}))
const xml =
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls
    .map((u) => `  <url>\n    <loc>${u.loc}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`)
    .join('\n') +
  '\n</urlset>\n'
writeFileSync(join(dist, 'sitemap.xml'), xml)

// 「いつも最新」の短いURL(LINEのリッチメニュー等から固定リンクで使う)。
// /unsei → 今月の干支別ランキング、/kichijitsu・/rokuyo → 今年のカレンダー。毎月の再デプロイで行き先が更新される
const latest = currentLinks()
for (const [name, to] of [['unsei', latest.unsei], ['kichijitsu', latest.kichijitsu], ['rokuyo', latest.rokuyo]]) {
  const url = SITE + to
  writeFileSync(
    join(dist, `${name}.html`),
    `<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="canonical" href="${url}"><meta http-equiv="refresh" content="0; url=${to}"><title>こよみサジュ</title><script>location.replace(${JSON.stringify(to)} + location.search)</script></head><body><a href="${to}">${url}</a></body></html>\n`,
  )
}

// AI向けのサイト案内(https://llmstxt.org/)
writeFileSync(join(dist, 'llms.txt'), llmsTxt())
writeFileSync(join(dist, 'llms-full.txt'), llmsFullTxt())

// LINE の自動配信で使う日付ごとの文面(api/line-notify.js が読む)
writeFileSync(join(dist, 'line-messages.json'), JSON.stringify(messageSchedule(todayJst())))

console.log(`prerendered ${routes.length} pages, sitemap ${urls.length} urls, llms.txt`)
