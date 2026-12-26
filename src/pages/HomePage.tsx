import { useEffect, useState } from 'react'
import { BirthForm } from '../components/BirthForm'
import { Faq } from '../components/Faq'
import { LineBand } from '../components/LineFriend'
import { KaiunCalendar } from '../components/KaiunCalendar'
import { PurposeDays } from '../components/PurposeDays'
import { Ranking } from '../components/Ranking'
import { TodayCard } from '../components/TodayCard'
import { useT } from '../lib/i18n'
import { todayJst } from '../lib/jst'
import { getDayInfo, type DayInfo, type Pillars } from '../lib/koyomi'
import { FORTUNE_YEARS, pathOf } from '../routes'

// トップはビルド時に事前レンダリングする(AIクローラーなどJSを実行しない読み手にも本文が届くように)。
// 「今日」で内容が変わる部分(今日のこよみ・ランキング・開運カレンダー)はマウント後にクライアントで描画する。
export function HomePage() {
  const { t } = useT()
  const [today, setToday] = useState<DayInfo | null>(null)
  useEffect(() => {
    const now = todayJst()
    setToday(getDayInfo(now.year, now.month, now.day))
  }, [])
  const [pillars, setPillars] = useState<Pillars | null>(null)
  const year = FORTUNE_YEARS[FORTUNE_YEARS.length - 1]

  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">{t('韓国式四柱推命 × 日本の開運暦', '한국식 사주 × 일본의 개운력')}</p>
            <h1>
              {t('あなたの', '당신의 ')}
              <em>{t('運命', '운명')}</em>
              {t('と、', '과, ')}
              <br />
              <em>{t('動くべき日', '움직여야 할 날')}</em>
              <span className="nw">{t('がわかる。', '을 알 수 있다.')}</span>
            </h1>
            <p className="lead">
              {t(
                'あなたが動く日、休む日がわかる。生年月日から韓国式の四柱推命であなたの本質と今月の流れを読み、六曜と開運日で「いつ、何をするか」までお伝えします。',
                '당신이 움직일 날, 쉴 날을 알 수 있습니다. 생년월일로 한국식 사주를 봐서 당신의 본질과 이달의 흐름을 읽고, 육요와 개운일로 "언제, 무엇을 할지"까지 알려드립니다.',
              )}
            </p>
            <p className="hero-actions">
              <a className="btn-sub" href="#today">{t('今日の運勢を見る', '오늘의 운세 보기')}</a>
              <a className="btn-sub" href="#form">{t('生年月日で鑑定する', '생년월일로 감정하기')}</a>
            </p>
            <img
              className="hero-anim"
              src="/og-anim.gif"
              width={600}
              height={315}
              loading="lazy"
              decoding="async"
              alt={t('筆で「福・運・健・財」を書くアニメーション', '붓으로 「복·운·건·재」를 쓰는 애니메이션')}
            />
          </div>
          <div className="hero-today" id="today">
            {today ? <TodayCard info={today} /> : <div className="today-card placeholder" aria-hidden />}
          </div>
          <div className="hero-form" id="form">
            <BirthForm onPillars={setPillars} />
            <ul className="result-guide" aria-label={t('鑑定でわかること', '감정으로 알 수 있는 것')}>
              <li>{t('四柱(年・月・日・時)と五行のバランス', '사주(연·월·일·시)와 오행의 균형')}</li>
              <li>{t('今月・来月の運勢と、開運日・注意日', '이달·다음 달의 운세와 개운일·주의일')}</li>
              <li>{t('どの条件で計算したか(時刻補正・節入り)の表示', '어떤 조건으로 계산했는지(시각 보정·절입) 표시')}</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="section year-section">
        <div className="wrap">
          <a className="year-banner" href={pathOf({ page: 'year', year })}>
            {t(`${year}年の干支別運勢を公開中`, `${year}년 띠별 연간 운세 공개`)} →
          </a>
        </div>
      </section>

      {today && <Ranking today={today} />}

      {today && <KaiunCalendar today={today} />}

      {today && <PurposeDays p={pillars} />}

      <section className="section about" id="about">
        <div className="wrap">
          <p className="eyebrow center">HOW IT WORKS</p>
          <h2 className="section-title">{t('こよみサジュの占い方', '코요미 사주의 점치는 법')}</h2>
          <ol className="steps">
            <li>
              <span className="step-no">一</span>
              <h3>{t('四柱推命(韓国式)', '사주(한국식)')}</h3>
              <p>
                {t(
                  '生まれた年・月・日・時の干支から、あなたの本質と五行のバランスを読み解きます。韓国で「サジュ」と呼ばれ親しまれている占術です。',
                  '태어난 연·월·일·시의 간지로 당신의 본질과 오행의 균형을 풀어냅니다. 한국에서 "사주"라고 불리며 친숙한 점술입니다.',
                )}
              </p>
            </li>
            <li>
              <span className="step-no">二</span>
              <h3>{t('六曜・開運日', '육요·개운일')}</h3>
              <p>
                {t(
                  '大安・仏滅などの六曜に、一粒万倍日・天赦日などの吉日を重ね、日ごとの吉凶を整理します。',
                  '대안·불멸 같은 육요에 일립만배일·천사일 같은 길일을 겹쳐 날마다의 길흉을 정리합니다.',
                )}
              </p>
            </li>
            <li>
              <span className="step-no">三</span>
              <h3>{t('あなたの開運アクション', '당신의 개운 행동')}</h3>
              <p>
                {t(
                  'ふたつを掛け合わせ、「この日にこれをすると◎」「ここは控えめに」を具体的にお届けします。',
                  '둘을 합쳐 "이날 이걸 하면 ◎", "이건 자제"를 구체적으로 알려드립니다.',
                )}
              </p>
            </li>
          </ol>
        </div>
      </section>

      <section className="section faq-section">
        <div className="wrap">
          <Faq route={{ page: 'home' }} />
        </div>
      </section>

      <LineBand />
    </>
  )
}
