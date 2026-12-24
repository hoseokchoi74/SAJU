import { bank } from '../data/bank'
import { CATEGORY_CAUTION, partLabel, partText } from '../data/daily'
import { useT } from '../lib/i18n'
import { todayJst } from '../lib/jst'
import { CATEGORIES, getPersonalDaily, type Pillars } from '../lib/koyomi'

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)
const WEEK_JA = '日月火水木金土'
const WEEK_KO = '일월화수목금토'

/** あなたの今日の運勢(個人)。みんな共通の「今日のこよみ」とは別に、日干・日支から計算する。 */
export function DailyCard({ p }: { p: Pillars }) {
  const { lang, t } = useT()
  const bk = bank(lang)
  const td = todayJst()
  const d = getPersonalDaily(p, td.year, td.month, td.day)
  const week = (lang === 'ko' ? WEEK_KO : WEEK_JA)[d.weekday]
  const godName = (g: Parameters<typeof bk.tenGodName>[0]) => bk.tenGodName(g)
  return (
    <section className="res-block daily" aria-labelledby="daily-title">
      <p className="res-label" id="daily-title">
        {t('あなたの今日の運勢', '당신의 오늘의 운세')}
        <small className="daily-date">
          {td.month}/{td.day}({week})
        </small>
        <span className="stars" aria-label={`${d.overall}/5`}>{stars(d.overall)}</span>
      </p>
      <ul className="daily-cats">
        {CATEGORIES.map((c) => (
          <li key={c}>
            <span>{bk.categoryLabel(c)}</span>
            <b className="stars" aria-label={`${d.scores[c]}/5`}>{stars(d.scores[c])}</b>
          </li>
        ))}
      </ul>
      {d.topPart && (
        <p className="rank-line">
          <b className="ok">{t('今日の注目', '오늘의 포인트')}</b>
          <em className="daily-tag">{partLabel(d.topPart, lang, godName)}</em>
          {partText(d.topPart, lang)}
        </p>
      )}
      {d.cautionCategory ? (
        <p className="rank-line">
          <b className="ng">{t('注意点', '주의점')}</b>
          {CATEGORY_CAUTION[d.cautionCategory][lang]}
          {d.cautionPart && <> {partText(d.cautionPart, lang)}</>}
        </p>
      ) : (
        <p className="rank-line">
          <b className="ng">{t('注意点', '주의점')}</b>
          {t('今日は特に大きな注意点はありません。', '오늘은 특별히 큰 주의점이 없습니다.')}
        </p>
      )}
      <details className="daily-basis">
        <summary>{t('この運勢の計算根拠', '이 운세의 계산 근거')}</summary>
        <p>
          {t(
            `あなたの日干「${p.dayMaster}」・日支「${p.day[1]}」と、今日の干支「${d.dayPillar}」・六曜「${d.rokuyo}」から計算しています。時刻が不明でも結果は変わりません。`,
            `당신의 일간「${p.dayMaster}」·일지「${p.day[1]}」와 오늘의 간지「${d.dayPillar}」·육요「${d.rokuyo}」로 계산합니다. 출생 시각을 몰라도 결과는 같습니다.`,
          )}
        </p>
        <ul>
          {d.parts.map((x, i) => (
            <li key={i}>
              <b>{partLabel(x, lang, godName)}</b> {partText(x, lang)}
            </li>
          ))}
        </ul>
        <p>
          {t(
            '※「今日のこよみ」(六曜・選日)はみんな共通です。こちらはあなたの生年月日から個人用に計算した目安で、結果を保証するものではありません。',
            '※「오늘의 달력」(육요·선일)은 모두에게 같습니다. 이쪽은 당신의 생년월일로 개인용으로 계산한 참고 지표이며 결과를 보장하지 않습니다.',
          )}
        </p>
      </details>
    </section>
  )
}
