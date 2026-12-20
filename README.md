# こよみサジュ (koyomisaju.com)

韓国式四柱推命 × 日本の六曜で「動く日・休む日」を伝える、日本向けの占いサイト。

## 構成
- **暦計算**: [@fullstackfamily/manseryeok](https://github.com/urstory/manseryeok-js) (KASI基準の万歳暦) — AI不使用
- `src/lib/koyomi.ts` — 六曜 / 選日(天赦日・一粒万倍日・寅の日・巳の日・己巳の日) / 干支の月運スコア / 四柱(出生地経度で真太陽時補正)
- `src/data/content.ts` — 文章テンプレートバンク(日本語 + 検討用韓国語)
- `src/lib/i18n.tsx` — 検討用の韓国語表示(開発サーバー、または `?review` 付きURLでのみ切替ボタン表示)

## ページ構成(SEO)
| URL | 内容 | 描画 |
|---|---|---|
| `/` | トップ(今日のこよみ・無料鑑定・ランキング) | 事前レンダリング(今日のこよみ・ランキング・カレンダーはマウント後に描画) |
| `/about` | 占いの仕組み・計算方法・出典・検証 | 〃 |
| `/kichijitsu/2026` | 年間の吉日カレンダー | ビルド時に事前レンダリング |
| `/rokuyo/2026` | 年間の六曜カレンダー | 〃 |
| `/unsei/2026-10` | 月別の干支ランキング | 〃 |
| `/eto/tora/2026-10` | 干支×月の運勢 | 〃 |
| `/unsei/2027` | 年間の干支ランキング | 〃 |
| `/eto/tora/2027` | 干支×年の運勢(文章は `src/data/year2027.ts`) | 〃 |

- `src/routes.ts` がページ一覧・タイトル/説明文・範囲(暦ページの年 `YEARS`、月別ページ `FIRST_MONTH`〜`LAST_MONTH`)を持つ。
- `npm run build` = クライアントビルド → SSRビルド(`src/entry-server.tsx`)→ `scripts/prerender.mjs` で `dist/**.html` と `sitemap.xml` を生成。Vercel の `cleanUrls` で拡張子なしのURLになる。
- ナビの「今月・今年」はビルド日時で決まるため、毎月1日 09:05(JST)に Vercel Cron が `api/redeploy.js` を呼び、Deploy Hook で自動再デプロイする(Vercel 環境変数 `DEPLOY_HOOK_URL`・`CRON_SECRET` が必要)。範囲を延ばすときは `LAST_MONTH` / `YEARS` を更新(公開済みURLを消さないよう `FIRST_MONTH` は動かさない)。

## LINE 自動配信
- 毎朝 7時台(JST)に Vercel Cron が `api/line-notify.js` を呼び、その日の文面があれば友だち全員に一斉配信する。配信するのは**毎月1日**と**最強開運日(天赦日 / 一粒万倍日×大安)**だけ(2027年は月1〜4通)。
- 文面はビルド時に `src/lib/notify.ts` が `dist/line-messages.json` に書き出す。
- 有効にするには Vercel の環境変数 `LINE_CHANNEL_ACCESS_TOKEN`(LINE Developers → Messaging API のチャネルアクセストークン)と `CRON_SECRET` を設定して再デプロイする。トークンがなければ何も送らない。
- 確認(送信しない): `curl -H "Authorization: Bearer <CRON_SECRET>" "https://koyomisaju.com/api/line-notify?dry=1&date=2027-01-01"`
- 配信通数は「友だち数 × 配信回数」で数えられる。料金プランの無料枠を超えないか確認すること。LINE Official Account Manager 側で同じ内容を予約配信している場合は、二重にならないよう止める。

## AEO / GEO(AI検索・回答エンジン向け)
- `src/seo.ts` — 各ページの「よくある質問」を暦エンジンの計算結果から生成。同じ文を画面表示と `FAQPage` 構造化データに使う(不一致を防ぐ)。ほかに `WebPage`(dateModified)・`BreadcrumbList`、`index.html` に `WebSite`・`Organization`。
- `dist/llms.txt`・`dist/llms-full.txt` — AI向けのサイト案内と主要な事実(ビルド時に生成)。
- `public/robots.txt` — AIクローラー(GPTBot・OAI-SearchBot・ClaudeBot・PerplexityBot など)を明示的に許可。
- IndexNow — 毎月1日 10:05(JST)に Vercel Cron が `api/indexnow.js` で全URLを通知(Bing 経由で ChatGPT 検索にも反映)。手動: `node scripts/indexnow.mjs`。キーファイルは `public/<キー>.txt`。

## 開発
```bash
npm install
npm run dev      # http://localhost:5180 (launch.json は --host 付き、同一Wi-Fiのスマホから確認可)
npm run build
```

## メモ
- 生年月日は新暦(西暦)のみ受け付ける。日本では旧暦の誕生日を使わず、四柱推命も節気基準のため。
- 旧暦は六曜計算にのみ使用。KASIの旧暦で2026〜2027年・2033〜2034年の六曜を日本のカレンダーと全日照合済み(差異0)。2033年の閏月はKASIも閏11月で、旧暦2033年問題の影響なし。
- ライブラリ内蔵の時刻補正は東経135°より東で分が60を超えるため、補正は `getPillars` で自前実装。
- **節入り**: manseryeok の節気データは全年同じ固定値で、月柱の切り替わり日も年によってずれる。`src/lib/sekki.ts` で 2004〜2027年は国立天文台の公表値(`setsu-naoj.ts`)、それ以外は太陽視黄経の計算式(Meeus, 残差±12分)で節入りを決め、選日の月と四柱の年柱・月柱に使う。NAOJ が翌年分を公表したら `scripts/gen-setsu-naoj.mts` で表を更新する。
- 選日(天赦日・一粒万倍日・寅/巳/己巳の日)は2026〜2027年を日本の吉日カレンダーと照合済み(差異0)。
