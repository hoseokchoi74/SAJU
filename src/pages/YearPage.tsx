import { bank } from '../data/bank'
import { birthYears, fmtDays, texts, ZODIAC } from '../data/content'
import { yearText } from '../data/year2027'
import { Faq, Updated } from '../components/Faq'
import { Breadcrumb } from '../components/Layout'
import { LineCard } from '../components/LineFriend'
import { useT } from '../lib/i18n'
import { ELEMENT_LUCK, getMonthDays, getZodiacMonthly, getZodiacYearly, type DayInfo } from '../lib/koyomi'
import { hasMonth, pathOf } from '../routes'

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)

/** 年の天赦日と、天赦日×一粒万倍日の最強開運日 */
function yearBestDays(year: number) {
  const all = MONTHS.flatMap((m) => getMonthDays(year, m))
  const tensha = all.filter((d) => d.senjitsu.includes('天赦日'))
  return { tensha, strongest: tensha.filter((d) => d.senjitsu.includes('一粒万倍日')) }
}

function KichiBlock({ year }: { year: number }) {
  const { lang, t } = useT()
  const tx = texts(lang)
  const { tensha, strongest } = yearBestDays(year)
  const label = (d: DayInfo) => `${d.month}/${d.day}(${tx.weekdays[d.weekday]})`
  return (
    <section className="card-block best">
      <h2>{t(`${year}年の主な開運日`, `${year}년 주요 개운일`)}</h2>
      <ul className="day-list">
        {tensha.map((d) => (
          <li key={`${d.month}-${d.day}`}>
            <b>{label(d)}</b>
            <span className="tags">
              {[d.rokuyo, ...d.senjitsu.map((s) => tx.senjitsuName(s))].join('・')}
              {strongest.includes(d) && t('(最強開運日)', '(최강 개운일)')}
            </span>
          </li>
        ))}
      </ul>
      <p className="note">
        <a href={pathOf({ page: 'kichijitsu', year })}>{t(`${year}年の吉日カレンダーをすべて見る`, `${year}년 길일 달력 전체 보기`)} →</a>
      </p>
    </section>
  )
}

export function YearRankingPage({ year }: { year: number }) {
  const { lang, t } = useT()
  const tx = texts(lang)
  const data = getZodiacYearly(year)
  const ranked = [...data.list].sort((a, b) => a.rank - b.rank)
  const title = t(`${year}年の干支別運勢ランキング`, `${year}년 띠별 연간 운세 랭킹`)

  return (
    <div className="wrap page">
      <Breadcrumb items={[[t('トップ', '홈'), '/'], [title]]} />
      <header className="page-head">
        <p className="eyebrow">YEARLY FORTUNE</p>
        <h1>{title}</h1>
        <p className="lead">
          {t(`${year}年の干支は`, `${year}년의 간지는 `)}
          <b>{data.yearPillar}</b>
          {t(
            '(ひのとひつじ)。生まれ年の干支と丁未との相性から、一年の流れを読み解きます。四柱推命の一年は立春(2月4日頃)から始まります。',
            '(정미). 태어난 해의 띠와 정미년의 궁합으로 한 해의 흐름을 풀어냅니다. 사주의 한 해는 입춘(2월 4일경)부터 시작합니다.',
          )}
        </p>
        <Updated />
      </header>

      <h2 className="visually-hidden">{t('12干支の運勢ランキング', '12띠 운세 랭킹')}</h2>
      <ol className="rank-grid static">
        {ranked.map((z) => {
          const zd = ZODIAC[z.branch]
          const y = yearText(lang, z.branch)
          const lucky = tx.luck[z.luckyElement]
          const href = pathOf({ page: 'etoYear', branch: z.branch, year })
          return (
            <li key={z.branch} className={z.rank <= 3 ? `rank-card top top${z.rank}` : 'rank-card'}>
              <a className="rank-head" href={href}>
                <span className="rank-no">{z.rank}<small>{t('位', '위')}</small></span>
                <span className="zodiac-seal">{zd.kanji}</span>
                <span className="rank-name">
                  <b>
                    {t(`${zd.kanji}(${zd.yomi})年`, `${zd.ko}(${zd.kanji})`)}
                    {lang === 'ja' && zd.animal !== zd.yomi && <span className="animal">{zd.animal}</span>}
                  </b>
                  <small>{birthYears(z.branch).slice(0, 4).join('・')}{t('年生まれ', '년생')}</small>
                </span>
                <span className="stars" aria-label={`${z.stars}/5`}>{stars(z.stars)}</span>
              </a>
              <p className="rank-title">{y.title}</p>
              <p className="rank-line"><b className="ok">{t('開運', '개운')}</b>{y.action}</p>
              <p className="rank-line"><b className="ng">{t('注意', '주의')}</b>{y.caution}</p>
              <p className="lucky">
                <span className="dot" style={{ background: ELEMENT_LUCK[z.luckyElement].color }} />
                {t('ラッキーカラー', '행운의 색')} {lucky.colorName}
                <span className="sep">／</span>
                {t('方位', '방위')} {lucky.direction}
              </p>
              <a className="more" href={href}>{t('詳しく見る', '자세히 보기')} →</a>
            </li>
          )
        })}
      </ol>

      <KichiBlock year={year} />
      <Faq route={{ page: 'year', year }} />
      <LineCard context="page" />

      <nav className="link-cards">
        <a href={pathOf({ page: 'rokuyo', year })}>{t(`${year}年の六曜カレンダー`, `${year}년 육요 달력`)} →</a>
        <a href="/#top">{t('生年月日であなただけの運勢を無料鑑定', '생년월일로 나만의 운세 무료 감정')} →</a>
      </nav>
    </div>
  )
}

export function EtoYearPage({ branch, year }: { branch: number; year: number }) {
  const { lang, t } = useT()
  const tx = texts(lang)
  const bk = bank(lang)
  const data = getZodiacYearly(year)
  const z = data.list[branch]
  const zd = ZODIAC[branch]
  const y = yearText(lang, branch)
  const lucky = tx.luck[z.luckyElement]
  const months = MONTHS.map((month) => ({ month, m: getZodiacMonthly(year, month).list[branch] }))
  const name = t(`${zd.kanji}年(${zd.yomi}どし)`, `${zd.ko}(${zd.kanji})`)
  const title = t(`${zd.kanji}年生まれ ${year}年の運勢`, `${zd.ko} ${year}년 운세`)
  const sections: [string, string][] = [
    [t('金運', '금운'), y.money],
    [t('仕事運', '일운'), y.work],
    [t('恋愛・結婚運', '연애·결혼운'), y.love],
    [t('暮らしのヒント', '생활 힌트'), y.life],
  ]

  return (
    <div className="wrap page">
      <Breadcrumb
        items={[
          [t('トップ', '홈'), '/'],
          [t(`${year}年の干支別運勢`, `${year}년 띠별 운세`), pathOf({ page: 'year', year })],
          [name],
        ]}
      />
      <header className="page-head eto-head">
        <span className="zodiac-seal big">{zd.kanji}</span>
        <div>
          <p className="eyebrow">{year} FORTUNE</p>
          <h1>{title}</h1>
          <p className="sub">
            {lang === 'ja' ? `${zd.animal}年` : zd.ko}・{t('総合', '종합')} <span className="stars">{stars(z.stars)}</span>・
            {t(`12支中${z.rank}位`, `12띠 중 ${z.rank}위`)}
          </p>
          <Updated />
        </div>
      </header>

      <section className="card-block">
        <h2>{y.title}</h2>
        <p>{y.overall}</p>
        <p className="rank-line"><b className="ok">{t('開運', '개운')}</b>{y.action}</p>
        <p className="rank-line"><b className="ng">{t('注意', '주의')}</b>{y.caution}</p>
        <p className="note">
          {t(
            `${year}年の干支は${data.yearPillar}。${zd.kanji}との関係は「${z.relation}」です。`,
            `${year}년의 간지는 ${data.yearPillar}. ${zd.kanji}와의 관계는 "${z.relation}"입니다.`,
          )}
        </p>
      </section>

      <div className="two-col">
        {sections.map(([label, body]) => (
          <section className="card-block" key={label}>
            <h2>{label}</h2>
            <p>{body}</p>
          </section>
        ))}
      </div>

      <dl className="lucky-grid wide">
        <div>
          <dt>{t('ラッキーカラー', '행운의 색')}</dt>
          <dd><span className="dot" style={{ background: ELEMENT_LUCK[z.luckyElement].color }} />{lucky.colorName}</dd>
        </div>
        <div>
          <dt>{t('ラッキー方位', '행운의 방위')}</dt>
          <dd>{lucky.direction}</dd>
        </div>
      </dl>

      <section className="card-block">
        <h2>{t(`${year}年の月別運勢`, `${year}년 월별 운세`)}</h2>
        <ul className="month-list">
          {months.map(({ month, m }) => (
            <li key={month}>
              <b>{month}{t('月', '월')}</b>
              <span className="stars" aria-label={`${m.stars}/5`}>{stars(m.stars)}</span>
              {hasMonth({ year, month }) ? (
                <a href={pathOf({ page: 'eto', branch, ym: { year, month } })}>{bk.relation(m.relation, m.variant).title}</a>
              ) : (
                <span>{bk.relation(m.relation, m.variant).title}</span>
              )}
              <small>{t('開運日', '개운일')} {fmtDays(month, m.luckyDays)}</small>
            </li>
          ))}
        </ul>
        <p className="note">
          {t(
            `※ 1月は立春前のため、四柱推命ではまだ${year - 1}年の流れが残ります。`,
            `※ 1월은 입춘 전이라 사주에서는 아직 ${year - 1}년의 흐름이 남아 있습니다.`,
          )}
        </p>
      </section>

      <KichiBlock year={year} />

      <section className="card-block">
        <h2>{t(`${zd.kanji}年生まれの方`, `${zd.ko}에 해당하는 분`)}</h2>
        <p className="inline-days">
          {birthYears(branch)
            .map((b) => t(`${b}年生まれ(${year - b}歳になる年)`, `${b}년생(${year - b}세가 되는 해)`))
            .join('、')}
        </p>
        <p className="note">
          {t(
            '※ 四柱推命では年の切り替わりは立春(2月4日頃)です。1月〜立春前に生まれた方は前年の干支になります。',
            '※ 사주에서는 해가 바뀌는 기준이 입춘(2월 4일경)입니다. 1월~입춘 전에 태어난 분은 전년도 띠가 됩니다.',
          )}
        </p>
      </section>

      <Faq route={{ page: 'etoYear', branch, year }} />

      <nav className="zodiac-chips" aria-label={t('ほかの干支', '다른 띠')}>
        {ZODIAC.map((o, b) => (
          <a key={b} href={pathOf({ page: 'etoYear', branch: b, year })} className={b === branch ? 'on' : undefined}>
            {o.kanji}
          </a>
        ))}
      </nav>

      <LineCard context="page" />

      <nav className="link-cards">
        <a href={pathOf({ page: 'year', year })}>{t(`${year}年の干支別ランキング`, `${year}년 띠별 랭킹`)} →</a>
        <a href="/#top">{t('生年月日で金運・恋愛運・仕事運まで無料鑑定', '생년월일로 재물운·연애운·일운까지 무료 감정')} →</a>
      </nav>
    </div>
  )
}
