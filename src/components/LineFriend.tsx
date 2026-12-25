import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import qrcode from 'qrcode-generator'
import { LINE_ADD_OPEN, LINE_ADD_URL } from '../config'
import { useT } from '../lib/i18n'

/** 友だち追加の準備中案内(LINE_ADD_OPEN が false のときだけ出す) */
function LineNotice({ onClose }: { onClose: () => void }) {
  const { t } = useT()
  const ref = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    ref.current?.focus()
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', esc)
    return () => window.removeEventListener('keydown', esc)
  }, [onClose])
  return createPortal(
    <div className="line-notice-back" onClick={onClose}>
      <div className="line-notice" role="dialog" aria-modal="true" aria-labelledby="line-notice-title" onClick={(e) => e.stopPropagation()}>
        <h2 id="line-notice-title">{t('LINEの友だち追加は準備中です', 'LINE 친구 추가는 준비 중입니다')}</h2>
        <p>
          {t(
            'LINE公式アカウントの仕様変更にともない、新しいアカウントを準備しています。友だち追加は、2027年1月末ごろ(予定)に再開します。',
            'LINE 공식 계정의 사양 변경에 따라 새 계정을 준비하고 있습니다. 친구 추가는 2027년 1월 말경(예정)에 재개합니다.',
          )}
        </p>
        <p>
          {t(
            '今日の運勢・干支別ランキング・開運カレンダーは、このサイトでいつでもご覧いただけます。',
            '오늘의 운세·띠별 랭킹·개운 달력은 이 사이트에서 언제든 보실 수 있습니다.',
          )}
        </p>
        <button ref={ref} type="button" className="btn-sub" onClick={onClose}>
          {t('閉じる', '닫기')}
        </button>
      </div>
    </div>,
    document.body,
  )
}

/** LINE公式の「友だち追加」ボタン(LINE のブランドガイドラインに沿って公式画像を使う) */
function AddButton() {
  const [open, setOpen] = useState(false)
  const img = <img src="https://scdn.line-apps.com/n/line_add_friends/btn/ja.png" alt="友だち追加" height={36} width={116} />
  if (LINE_ADD_OPEN)
    return (
      <a className="line-add" href={LINE_ADD_URL} target="_blank" rel="noopener">
        {img}
      </a>
    )
  return (
    <>
      <button type="button" className="line-add" onClick={() => setOpen(true)}>
        {img}
      </button>
      {open && <LineNotice onClose={() => setOpen(false)} />}
    </>
  )
}

/** 友だち追加URLのQRコード(PCで表示。スマホで読み取ってもらう) */
function Qr({ size = 120 }: { size?: number }) {
  const qr = qrcode(0, 'M')
  qr.addData(LINE_ADD_URL)
  qr.make()
  const n = qr.getModuleCount()
  let d = ''
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (qr.isDark(r, c)) d += `M${c},${r}h1v1h-1z`
  return (
    <svg className="line-qr" viewBox={`-2 -2 ${n + 4} ${n + 4}`} width={size} height={size} role="img" aria-label="LINE友だち追加QRコード">
      <rect x="-2" y="-2" width={n + 4} height={n + 4} fill="#fff" />
      <path d={d} fill="#000" />
    </svg>
  )
}

/** トップの大きな帯 */
export function LineBand() {
  const { t } = useT()
  if (!LINE_ADD_URL) return null
  return (
    <section className="line-cta" id="line">
      <div className="wrap line-inner">
        <div>
          <h2>{t('開運日のお知らせや今月の運勢をLINEでお届け', '개운일 알림과 이달의 운세를 LINE으로 보내드립니다')}</h2>
          <p>{t('友だち追加は無料。配信はいつでも停止できます。', '친구 추가는 무료. 수신은 언제든 끌 수 있습니다.')}</p>
          <div className="line-actions">
            <AddButton />
          </div>
        </div>
        {LINE_ADD_OPEN && (
          <div className="line-qr-box">
            <Qr />
            <small>{t('スマホで読み取り', '휴대폰으로 스캔')}</small>
          </div>
        )}
      </div>
    </section>
  )
}

/** 鑑定結果や運勢ページの下に置く小さなカード */
export function LineCard({ context }: { context: 'result' | 'page' }) {
  const { t } = useT()
  if (!LINE_ADD_URL) return null
  return (
    <aside className="line-card">
      <div className="line-card-text">
        <b>
          {context === 'result'
            ? t('あなたの開運日を忘れないように', '나의 개운일을 잊지 않도록')
            : t('毎月の運勢と開運日をLINEで', '매달의 운세와 개운일을 LINE으로')}
        </b>
        <span>
          {context === 'result'
            ? t('LINEで友だち追加すると、開運日のお知らせや月の運勢が届きます。', 'LINE 친구 추가하면 개운일 알림과 월 운세를 받을 수 있습니다.')
            : t('一粒万倍日・天赦日などの最強開運日もお知らせします。', '일립만배일·천사일 같은 최강 개운일도 알려드립니다.')}
        </span>
      </div>
      <AddButton />
    </aside>
  )
}

/** フッター用のテキストリンク */
export function LineLink() {
  const { t } = useT()
  const [open, setOpen] = useState(false)
  if (!LINE_ADD_URL) return null
  const label = t('LINE公式アカウント', 'LINE 공식 계정')
  if (LINE_ADD_OPEN)
    return (
      <a href={LINE_ADD_URL} target="_blank" rel="noopener">
        {label}
      </a>
    )
  return (
    <>
      <a
        href="#line"
        role="button"
        onClick={(e) => {
          e.preventDefault()
          setOpen(true)
        }}
      >
        {label}
      </a>
      {open && <LineNotice onClose={() => setOpen(false)} />}
    </>
  )
}
