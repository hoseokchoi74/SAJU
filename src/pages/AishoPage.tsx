import { useState, type FormEvent } from 'react'
import { PersonFields } from '../components/PersonFields'
import { Faq, Updated } from '../components/Faq'
import { Breadcrumb } from '../components/Layout'
import { LineCard } from '../components/LineFriend'
import { bank } from '../data/bank'
import { adviceText, basisText, FACTOR_LABEL, factorText } from '../data/compat'
import { compat, type Compat, type CompatKind } from '../lib/compat'
import { useT } from '../lib/i18n'
import { computePerson, initialPerson, type PersonError } from '../lib/person'
import type { Pillars } from '../lib/koyomi'
import { currentLinks } from '../routes'

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)
const ERRORS: Record<PersonError, [string, string]> = {
  future: ['生年月日が未来の日付になっています', '생년월일이 미래 날짜입니다'],
  lunar: ['その旧暦の日付は存在しません', '존재하지 않는 음력 날짜입니다'],
  calc: ['この日付は暦データの都合で計算できません。生年月日か出生地を変えてお試しください。', '이 날짜는 달력 데이터 문제로 계산할 수 없습니다. 생년월일이나 출생지를 바꿔 보세요.'],
}

export function AishoPage() {
  const { lang, t } = useT()
  const bk = bank(lang)
  const [a, setA] = useState(initialPerson)
  const [b, setB] = useState(() => ({ ...initialPerson(), y: 1992 }))
  const [kind, setKind] = useState<CompatKind>('love')
  const [out, setOut] = useState<{ pa: Pillars; pb: Pillars; c: Compat } | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const links = currentLinks()

  function submit(e: FormEvent) {
    e.preventDefault()
    const ra = computePerson(a)
    const rb = computePerson(b)
    const bad = 'error' in ra ? ra.error : 'error' in rb ? rb.error : null
    if (bad || 'error' in ra || 'error' in rb) {
      setOut(null)
      setErr(bad ? t(...ERRORS[bad]) : null)
      return
    }
    setErr(null)
    setOut({ pa: ra.p, pb: rb.p, c: compat(ra.p, rb.p) })
  }

  const keys = kind === 'love' ? (['heart', 'life', 'value', 'balance', 'charm'] as const) : (['heart', 'life', 'value', 'balance'] as const)

  return (
    <div className="wrap page">
      <Breadcrumb items={[[t('トップ', '홈'), '/'], [t('相性診断', '궁합 진단')]]} />
      <header className="page-head">
        <p className="eyebrow">COMPATIBILITY</p>
        <h1>{t('二人の相性診断(韓国式四柱推命)', '두 사람의 궁합 진단(한국식 사주)')}</h1>
        <p className="lead">
          {t(
            '二人の生年月日から、日干・日支・生まれ年の干支・五行のバランスを見て、気持ちの通じやすさや暮らしのリズムなどの「傾向」を読み解きます。',
            '두 사람의 생년월일로 일간·일지·태어난 해의 간지·오행 균형을 보고, 마음의 통함과 생활 리듬 등의 "경향"을 풀어냅니다.',
          )}
        </p>
        <Updated />
      </header>

      <form className="birth-form aisho-form" onSubmit={submit}>
        <PersonFields title={t('あなた', '나')} value={a} onChange={setA} />
        <PersonFields title={t('お相手', '상대')} value={b} onChange={setB} />
        <button className="btn-primary" type="submit">{t('相性を診断する', '궁합 보기')}</button>
        {err && <p className="form-error" role="alert">{err}</p>}
        <p className="form-note">{t('登録不要・入力した生年月日は保存・送信されません', '가입 불필요 · 입력한 생년월일은 저장·전송되지 않습니다')}</p>
      </form>

      {out && (
        <div className="mini-result aisho-result" role="status">
          <div className="tabs small" role="tablist" aria-label={t('関係のタイプ', '관계 유형')}>
            {(['love', 'work'] as const).map((k) => (
              <button key={k} type="button" role="tab" aria-selected={kind === k} className={kind === k ? 'tab on' : 'tab'} onClick={() => setKind(k)}>
                {k === 'love' ? t('恋人・夫婦', '연인·부부') : t('仕事・友人', '일·친구')}
              </button>
            ))}
          </div>

          <div className="res-block theme">
            <p className="res-label">
              {t('総合の相性', '종합 궁합')}
              <span className="stars">{stars(out.c.total[kind])}</span>
            </p>
            <p className="aisho-pillars">
              {[[t('あなた', '나'), out.pa], [t('お相手', '상대'), out.pb]].map(([label, p]) => (
                <span key={label as string}>
                  <b>{label as string}</b> {(p as Pillars).year} / {(p as Pillars).month} / {(p as Pillars).day}
                </span>
              ))}
            </p>
          </div>

          <ul className="cat-list">
            {keys.map((k) => {
              const f = out.c.factors[k]
              return (
                <li key={k} className="cat">
                  <div className="cat-head">
                    <b>{FACTOR_LABEL[k][lang]}</b>
                    <span className="stars" aria-label={`${f.stars}/5`}>{stars(f.stars)}</span>
                  </div>
                  <p>{factorText(kind, k, f.stars, lang)}</p>
                  <p className="cat-basis">{t('根拠', '근거')}: {basisText(out.c, k, lang, bk.tenGodName, bk.elementName)}</p>
                </li>
              )
            })}
          </ul>

          <div className="res-block">
            <p className="res-label">{t('仲良くなるヒント', '사이좋아지는 힌트')}</p>
            <p>{adviceText(out.c, kind, lang)}</p>
          </div>

          <p className="form-note">
            {t('※ 傾向を読むヒントで、二人の関係を決めるものではありません。時柱は点数に使っていません。', '※ 경향을 읽는 힌트이며 두 사람의 관계를 정하는 것이 아닙니다. 시주는 점수에 쓰지 않았습니다.')}
          </p>
        </div>
      )}

      <section className="card-block">
        <h2>{t('相性の見方', '궁합 보는 법')}</h2>
        <ul className="plain-list">
          <li>{t('気持ちの通じやすさ: 二人の日干(本質)が天干合になるか、同じ五行か、互いを助ける・緊張させる関係かを見ます。', '마음의 통함: 두 사람의 일간(본질)이 천간합인지, 같은 오행인지, 서로 돕거나 긴장시키는 관계인지를 봅니다.')}</li>
          <li>{t('暮らしのリズム: 二人の日支(生活・パートナーの座)の関係(支合・三合・冲・刑・害など)を見ます。', '생활 리듬: 두 사람의 일지(생활·배우자 자리)의 관계(지합·삼합·충·형·해 등)를 봅니다.')}</li>
          <li>{t('価値観・縁: 生まれ年の十二支どうしの関係を見ます。', '가치관·인연: 태어난 해의 지지끼리의 관계를 봅니다.')}</li>
          <li>{t('補い合い: 一方に少ない五行を、もう一方が持っているかを見ます。', '서로 보완: 한쪽에 적은 오행을 다른 쪽이 가지고 있는지 봅니다.')}</li>
          <li>{t('魅力・刺激(恋人・夫婦のみ): 日支・年支が相手の桃花にあたるかを見ます。', '매력·자극(연인·부부만): 일지·연지가 상대의 도화에 해당하는지 봅니다.')}</li>
        </ul>
      </section>

      <Faq route={{ page: 'aisho' }} />
      <LineCard context="page" />

      <nav className="link-cards">
        <a href={links.unsei}>{t('今月の干支別運勢ランキング', '이달의 띠별 운세 랭킹')} →</a>
        <a href={links.kichijitsu}>{t('吉日カレンダー', '길일 달력')} →</a>
        <a href="/#form">{t('生年月日であなただけの運勢を無料鑑定', '생년월일로 나만의 운세 무료 감정')} →</a>
      </nav>
    </div>
  )
}
