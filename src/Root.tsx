import { useEffect, useState } from 'react'
import { Layout } from './components/Layout'
import { loadLang, LangProvider, reviewEnabled, saveLang, useT, type Lang } from './lib/i18n'
import { AboutPage } from './pages/AboutPage'
import { PrivacyPage, TermsPage } from './pages/LegalPage'
import { AishoPage } from './pages/AishoPage'
import { EtoPage } from './pages/EtoPage'
import { HomePage } from './pages/HomePage'
import { KichijitsuPage } from './pages/KichijitsuPage'
import { RokuyoPage } from './pages/RokuyoPage'
import { UnseiPage } from './pages/UnseiPage'
import { EtoYearPage, YearRankingPage } from './pages/YearPage'
import { pathOf, resolve, type Route } from './routes'

export function Root({ path }: { path: string }) {
  const route = resolve(path)
  // 事前レンダリングされたHTMLと一致させるため、初回は日本語で描画し、マウント後に検討用の言語設定を読む
  const [lang, setLang] = useState<Lang>('ja')
  const [review, setReview] = useState(false)

  useEffect(() => {
    setReview(reviewEnabled())
    setLang(loadLang())
  }, [])

  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const switchLang = () => {
    const next = lang === 'ja' ? 'ko' : 'ja'
    setLang(next)
    saveLang(next)
  }

  return (
    <LangProvider value={lang}>
      <Layout
        path={pathOf(route)}
        langSwitch={
          review && (
            <button type="button" className="lang-btn" onClick={switchLang} aria-label="表示言語の切り替え / 표시 언어 전환">
              {lang === 'ja' ? '한국어' : '日本語'}
            </button>
          )
        }
      >
        <Page route={route} />
      </Layout>
    </LangProvider>
  )
}

function Page({ route }: { route: Route }) {
  switch (route.page) {
    case 'home':
      return <HomePage />
    case 'about':
      return <AboutPage />
    case 'aisho':
      return <AishoPage />
    case 'privacy':
      return <PrivacyPage />
    case 'terms':
      return <TermsPage />
    case 'kichijitsu':
      return <KichijitsuPage year={route.year} />
    case 'rokuyo':
      return <RokuyoPage year={route.year} />
    case 'unsei':
      return <UnseiPage ym={route.ym} />
    case 'eto':
      return <EtoPage branch={route.branch} ym={route.ym} />
    case 'year':
      return <YearRankingPage year={route.year} />
    case 'etoYear':
      return <EtoYearPage branch={route.branch} year={route.year} />
    default:
      return <NotFound />
  }
}

function NotFound() {
  const { t } = useT()
  return (
    <div className="wrap page">
      <header className="page-head">
        <h1>{t('ページが見つかりません', '페이지를 찾을 수 없습니다')}</h1>
        <p className="lead">
          <a href="/">{t('トップページへ戻る', '홈으로 돌아가기')}</a>
        </p>
      </header>
    </div>
  )
}
