import { useEffect, useState, type ReactNode } from 'react'
import { useT } from '../lib/i18n'
import { currentLinks, FORTUNE_YEARS, pathOf } from '../routes'
import { LineLink } from './LineFriend'

export function Layout({ path, children, langSwitch }: { path: string; children: ReactNode; langSwitch?: ReactNode }) {
  const { t } = useT()
  const [menuOpen, setMenuOpen] = useState(false)
  const links = currentLinks()
  const year = FORTUNE_YEARS[FORTUNE_YEARS.length - 1]
  const yearHref = pathOf({ page: 'year', year })
  const current = (match: boolean) => (match ? ('page' as const) : undefined)

  useEffect(() => {
    if (!menuOpen) return
    const close = (e: KeyboardEvent) => e.key === 'Escape' && setMenuOpen(false)
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [menuOpen])

  return (
    <>
      <header className="site-header">
        <div className="wrap header-inner">
          <a className="logo" href="/">
            <span className="logo-seal">暦</span>
            <span className="logo-text">
              <b>{t('こよみサジュ', '코요미 사주')}</b>
              <small>{t('韓国式四柱推命 × 六曜', '한국식 사주 × 육요')}</small>
            </span>
          </a>
          <button
            type="button"
            className="menu-btn"
            aria-label={t('メニュー', '메뉴')}
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            onClick={() => setMenuOpen(!menuOpen)}
          >
            <span />
            <span />
          </button>
          <nav id="site-nav" className={menuOpen ? 'nav open' : 'nav'} onClick={() => setMenuOpen(false)}>
            <a href="/#today">{t('今日の運勢', '오늘의 운세')}</a>
            <a href={yearHref} aria-current={current(/^\/(unsei|eto\/[a-z]+)\/\d{4}$/.test(path))}>{t(`${year}年の運勢`, `${year}년 운세`)}</a>
            <a href={links.unsei} aria-current={current(/^\/(unsei|eto\/[a-z]+)\/\d{4}-\d{2}$/.test(path))}>{t('干支別の運勢', '띠별 운세')}</a>
            <a href="/aisho" aria-current={current(path === '/aisho')}>{t('相性診断', '궁합 진단')}</a>
            <a href={links.kichijitsu} aria-current={current(path.startsWith('/kichijitsu/'))}>{t('吉日カレンダー', '길일 달력')}</a>
            <a href={links.rokuyo} aria-current={current(path.startsWith('/rokuyo/'))}>{t('六曜カレンダー', '육요 달력')}</a>
            <a className="nav-cta" href="/#form">{t('無料で鑑定', '무료 감정')}</a>
          </nav>
          {langSwitch}
        </div>
      </header>

      <main id="top">{children}</main>

      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-top">
            <span className="logo-seal small">暦</span>
            <nav>
              <a href={yearHref}>{t(`${year}年の運勢`, `${year}년 운세`)}</a>
              <a href={links.unsei}>{t('干支別の運勢', '띠별 운세')}</a>
              <a href={links.kichijitsu}>{t('吉日カレンダー', '길일 달력')}</a>
              <a href={links.rokuyo}>{t('六曜カレンダー', '육요 달력')}</a>
              <a href="/about">{t('こよみサジュとは', '코요미 사주란?')}</a>
              <LineLink />
            </nav>
          </div>
          <p className="footer-legal">
            <a href="/privacy">{t('プライバシーポリシー', '개인정보 처리방침')}</a>
            <a href="/terms">{t('利用規約', '이용약관')}</a>
          </p>
          <p className="disclaimer">
            {t(
              '当サイトの占い結果はエンターテインメントとしてお楽しみください。暦の計算は韓国天文研究院(KASI)の万歳暦と国立天文台の暦要項に基づいています。',
              '이 사이트의 점 결과는 오락으로 즐겨 주세요. 달력 계산은 한국천문연구원(KASI) 만세력과 일본 국립천문대 역요항을 기반으로 합니다.',
            )}
          </p>
          <p className="copy">© 2026 {t('こよみサジュ', '코요미 사주')}</p>
        </div>
      </footer>
    </>
  )
}

/** パンくず(ページ上部) */
export function Breadcrumb({ items }: { items: [string, string?][] }) {
  return (
    <nav className="breadcrumb" aria-label="breadcrumb">
      <ol>
        {items.map(([label, href], i) => (
          <li key={i}>{href ? <a href={href}>{label}</a> : <span aria-current="page">{label}</span>}</li>
        ))}
      </ol>
    </nav>
  )
}
