import { Faq, Updated } from '../components/Faq'
import { Breadcrumb } from '../components/Layout'
import { useT } from '../lib/i18n'
import { currentLinks } from '../routes'

export function AboutPage() {
  const { t } = useT()
  const links = currentLinks()
  return (
    <div className="wrap page">
      <Breadcrumb items={[[t('トップ', '홈'), '/'], [t('こよみサジュとは', '코요미 사주란?')]]} />
      <header className="page-head">
        <p className="eyebrow">ABOUT</p>
        <h1>{t('こよみサジュとは', '코요미 사주란?')}</h1>
        <p className="lead">
          {t(
            'こよみサジュは、韓国式の四柱推命(サジュ)と日本の六曜・選日を組み合わせて「いつ、何をするとよいか」を伝える無料の占い・暦サイトです。',
            '코요미 사주는 한국식 사주와 일본의 육요·선일을 조합해 "언제, 무엇을 하면 좋은지"를 알려주는 무료 운세·달력 사이트입니다.',
          )}
        </p>
        <Updated />
      </header>

      <section className="card-block">
        <h2>{t('占いの仕組み', '점의 원리')}</h2>
        <ol className="plain-list">
          <li>
            <b>{t('四柱推命(韓国式)', '사주(한국식)')}</b>
            {t(
              ' — 生年月日と出生時刻から年柱・月柱・日柱・時柱の8文字を出し、日干(本質)と五行のバランスを読みます。月の運勢は、その月の干支が日干から見てどの十神(通変星)にあたるかで決まります。',
              ' — 생년월일과 출생 시각으로 연주·월주·일주·시주 여덟 글자를 내고 일간(본질)과 오행 균형을 읽습니다. 월운은 그 달의 간지가 일간 기준으로 어떤 십신에 해당하는지로 정해집니다.',
            )}
          </li>
          <li>
            <b>{t('干支の相性', '띠의 궁합')}</b>
            {t(
              ' — 生まれ年の十二支と、その月・その日の十二支の関係(支合・三合・冲・刑・害)で、干支別ランキングや開運日・注意日を出します。',
              ' — 태어난 해의 지지와 그 달·그날 지지의 관계(육합·삼합·충·형·해)로 띠별 랭킹과 개운일·주의일을 냅니다.',
            )}
          </li>
          <li>
            <b>{t('六曜・選日', '육요·선일')}</b>
            {t(
              ' — 大安・仏滅などの六曜と、一粒万倍日・天赦日・寅の日・巳の日を重ねて日ごとの吉凶を整理します。',
              ' — 대안·불멸 등 육요와 일립만배일·천사일·인일·사일을 겹쳐 날마다의 길흉을 정리합니다.',
            )}
          </li>
        </ol>
      </section>

      <section className="card-block">
        <h2>{t('暦の計算と出典', '달력 계산과 출처')}</h2>
        <ul className="plain-list">
          <li>
            {t('節入り(立春・啓蟄などの節気)の時刻: ', '절입(입춘·경칩 등) 시각: ')}
            <a href="https://eco.mtk.nao.ac.jp/koyomi/yoko/" rel="noopener">{t('国立天文台 暦計算室「暦要項」', '일본 국립천문대 역계산실 「역요항」')}</a>
            {t('(2004〜2027年)。それ以外の年は太陽の視黄経から計算しています。', '(2004~2027년). 그 밖의 해는 태양 시황경으로 계산합니다.')}
          </li>
          <li>
            {t('旧暦・干支: 韓国天文研究院(KASI)のデータにもとづく万歳暦(', '음력·간지: 한국천문연구원(KASI) 데이터 기반 만세력(')}
            <a href="https://github.com/urstory/manseryeok-js" rel="noopener">manseryeok-js</a>)
          </li>
          <li>
            {t('トップページの筆文字アニメーションは、', '메인 페이지의 붓글씨 애니메이션은 ')}
            <a href="http://kanjivg.tagaini.net" rel="noopener">KanjiVG</a>
            {t(' (© Ulrich Apel ほか)の字形データを加工して使用しています。ライセンス: ', ' (© Ulrich Apel 외)의 글자 획 데이터를 가공해 사용했습니다. 라이선스: ')}
            <a href="https://creativecommons.org/licenses/by-sa/3.0/deed.ja" rel="noopener">CC BY-SA 3.0</a>
          </li>
          <li>
            {t(
              '選日の月は日本の慣習どおり「節入り日を丸ごと新しい月」として判定します。四柱推命の年柱・月柱は、節入りの時刻と出生時刻を比べて決めます。',
              '선일의 달은 일본 관습대로 "절입일 하루 전체를 새 달"로 판정합니다. 사주의 연주·월주는 절입 시각과 출생 시각을 비교해 정합니다.',
            )}
          </li>
        </ul>
      </section>

      <section className="card-block">
        <h2>{t('検証', '검증')}</h2>
        <ul className="plain-list">
          <li>{t('2026〜2027年、2033〜2034年の六曜を日本の六曜カレンダーと全日照合(差異0)。', '2026~2027년, 2033~2034년 육요를 일본 육요 달력과 전일 대조(차이 0).')}</li>
          <li>{t('2026〜2027年の天赦日・一粒万倍日・寅の日・巳の日・己巳の日を日本の吉日カレンダーと照合(差異0)。', '2026~2027년 천사일·일립만배일·인일·사일·기사일을 일본 길일 달력과 대조(차이 0).')}</li>
          <li>{t('1930〜2049年の節入り日以外の年柱・月柱が万歳暦と一致することを確認。', '1930~2049년 절입일 외 연주·월주가 만세력과 일치함을 확인.')}</li>
        </ul>
        <p className="note">
          {t(
            '占いの結果はエンターテインメントとしてお楽しみください。健康に関する内容は生活のヒントであり、医療的な判断の代わりにはなりません。',
            '점 결과는 오락으로 즐겨 주세요. 건강 관련 내용은 생활 속 힌트이며 의료적 판단을 대신하지 않습니다.',
          )}
        </p>
      </section>

      <Faq route={{ page: 'about' }} />

      <nav className="link-cards">
        <a href="/#top">{t('生年月日で無料鑑定する', '생년월일로 무료 감정')} →</a>
        <a href={links.unsei}>{t('干支別の運勢ランキング', '띠별 운세 랭킹')} →</a>
        <a href={links.kichijitsu}>{t('吉日カレンダー', '길일 달력')} →</a>
      </nav>
    </div>
  )
}
