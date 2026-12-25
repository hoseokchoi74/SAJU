import { useMemo, useState } from 'react'
import { PURPOSE_LABEL, PURPOSE_NOTE, purposeReason } from '../data/purpose'
import { useT } from '../lib/i18n'
import { todayJst } from '../lib/jst'
import type { Pillars } from '../lib/koyomi'
import { findPurposeDays, PURPOSES, rangeDays, type Purpose, type PurposeDay, type Range, type WeekFilter } from '../lib/purpose'

const WEEK_JA = '日月火水木金土'
const WEEK_KO = '일월화수목금토'

export function PurposeDays({ p }: { p: Pillars | null }) {
  const { lang, t } = useT()
  const [purpose, setPurpose] = useState<Purpose>('contract')
  const [range, setRange] = useState<Range>('d60')
  const [week, setWeek] = useState<WeekFilter>('all')
  const today = todayJst()
  const res = useMemo(
    () => findPurposeDays(purpose, rangeDays(range, today), { p, week, today }),
    // today は日付が変わらない限り同じ
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [purpose, range, week, p, today.year, today.month, today.day],
  )
  const note = PURPOSE_NOTE[purpose]
  const wk = lang === 'ko' ? WEEK_KO : WEEK_JA
  const fmt = (x: PurposeDay) => `${x.day.month}/${x.day.day}(${wk[x.day.weekday]})`

  const row = (x: PurposeDay, bad: boolean) => (
    <li key={`${x.day.month}-${x.day.day}`} className={bad ? 'pd-item bad' : 'pd-item'}>
      <div className="pd-head">
        <b>{fmt(x)}</b>
        <span className="pd-rk">{x.day.rokuyo}</span>
        <span className={bad ? 'pd-tier ng' : 'pd-tier ok'}>
          {bad ? t('△ 避けたい日', '△ 피할 날') : x.tier === 'best' ? t('◎ 特におすすめ', '◎ 특히 추천') : t('○ おすすめ', '○ 추천')}
        </span>
      </div>
      <ul className="pd-reasons">
        {x.parts
          .filter((r) => (bad ? r.v < 0 : r.v > 0))
          .sort((a, b) => Math.abs(b.v) - Math.abs(a.v))
          .slice(0, 3)
          .map((r, i) => (
            <li key={i}>{purposeReason(r, purpose, lang)}</li>
          ))}
      </ul>
    </li>
  )

  return (
    <section className="section" id="purpose">
      <div className="wrap">
        <p className="eyebrow center">PURPOSE DAYS</p>
        <h2 className="section-title">{t('目的別 開運日', '목적별 개운일')}</h2>
        <p className="section-sub">
          {t('やりたいことを選ぶと、これからのおすすめの日と避けたい日を理由つきでお伝えします。', '하고 싶은 일을 고르면, 앞으로의 추천일과 피할 날을 이유와 함께 알려드립니다.')}
        </p>

        <div className="tabs" role="tablist" aria-label={t('目的', '목적')}>
          {PURPOSES.map((k) => (
            <button key={k} type="button" role="tab" aria-selected={purpose === k} className={purpose === k ? 'tab on' : 'tab'} onClick={() => setPurpose(k)}>
              {PURPOSE_LABEL[k][lang]}
            </button>
          ))}
        </div>

        <div className="pd-filters">
          <div className="tabs small" role="group" aria-label={t('期間', '기간')}>
            {([['rest', '今月', '이번 달'], ['next', '来月', '다음 달'], ['d60', '今後60日', '앞으로 60일']] as const).map(([k, ja, ko]) => (
              <button key={k} type="button" aria-pressed={range === k} className={range === k ? 'tab on' : 'tab'} onClick={() => setRange(k)}>{t(ja, ko)}</button>
            ))}
          </div>
          <div className="tabs small" role="group" aria-label={t('曜日', '요일')}>
            {([['all', 'すべて', '전체'], ['weekend', '土日のみ', '주말만'], ['weekday', '平日のみ', '평일만']] as const).map(([k, ja, ko]) => (
              <button key={k} type="button" aria-pressed={week === k} className={week === k ? 'tab on' : 'tab'} onClick={() => setWeek(k)}>{t(ja, ko)}</button>
            ))}
          </div>
        </div>

        <p className="pd-mode">
          {p
            ? t('あなた専用: 日支との相性も加味しています', '당신 전용: 일지와의 궁합도 반영했습니다')
            : t('みんな共通: 生年月日を入力すると、あなた専用の日が選べます(上の鑑定フォーム)', '모두 공통: 생년월일을 입력하면 당신 전용 날을 고를 수 있습니다(위 감정 폼)')}
        </p>

        <h3 className="pd-sub">{t('おすすめの日', '추천일')}</h3>
        {res.recommended.length ? (
          <ul className="pd-list">{res.recommended.map((x) => row(x, false))}</ul>
        ) : (
          <p className="pd-empty">{t('この期間におすすめの日は見つかりませんでした。期間を広げてみてください。', '이 기간에는 추천할 날을 찾지 못했습니다. 기간을 넓혀 보세요.')}</p>
        )}

        {res.avoid.length > 0 && (
          <>
            <h3 className="pd-sub">{t('避けたい日', '피할 날')}</h3>
            <ul className="pd-list">{res.avoid.map((x) => row(x, true))}</ul>
          </>
        )}

        {note && <p className="pd-note"><b>{t('ご注意', '주의')}</b> {note[lang]}</p>}
        <p className="form-note">
          {t(
            '※ 六曜・選日は暦に伝わる習慣で、結果を保証するものではありません。祝日は考慮していません。',
            '※ 육요·선일은 달력에 전해지는 관습이며 결과를 보장하지 않습니다. 공휴일은 반영하지 않습니다.',
          )}
        </p>
      </div>
    </section>
  )
}
