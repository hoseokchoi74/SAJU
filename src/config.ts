// サイト全体の設定

/**
 * LINE公式アカウントの友だち追加URL。
 * LINE Official Account Manager → ホーム → 友だちを増やす → 友だち追加ガイド の「URL」(https://lin.ee/xxxx)
 * または https://line.me/R/ti/p/@ベーシックID を入れる。空のあいだは友だち追加ボタンを表示しない。
 */
export const LINE_ADD_URL = 'https://lin.ee/qgBaCzS'

/**
 * 友だち追加を受け付けているか。
 * false のあいだは、LINEボタンを押すと「準備中」の案内を出し、QRコードは表示しない。
 * (現在のアカウントは 2027-04-30 に終了するため。新アカウントを作ったら LINE_ADD_URL を新URLにして true にする)
 */
export const LINE_ADD_OPEN = false
