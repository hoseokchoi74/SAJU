import { bank } from '../data/bank'
import { SEUN_RELATION, STAGE_KO, STAGE_TEXT } from '../data/flow'
import { currentDaeun, getDaeun, seunPair, type Gender } from '../lib/flow'
import { useT } from '../lib/i18n'
import { todayJst } from '../lib/jst'
import { tenGod, type Pillars } from '../lib/koyomi'
import type { BirthSummary } from '../lib/basis'

/** 運気の流れ: 大運(性別が必要)と歳運。計算は src/lib/flow.ts、文は既存の十神文と固定文 */
export function FlowBlock({ p, birth }: { p: Pillars; birth: BirthSummary }) {
  const { lang, t } = useT()
  const bk = bank(lang)
  const today = todayJst()
  const seuns = seunPair(p)
  const gender: Gender | undefined = birth.gender
  const dae = gender ? getDaeun(p, birth, gender) : null
  const cur = dae ? currentDaeun(dae, today) : -1
  const age = (a: { years: number; months: number }) =>
    t(`${a.years}歳${a.months ? `${a.months}か月` : ''}`, `${a.years}세${a.months ? ` ${a.months}개월` : ''}`)
  const curGod = dae && cur >= 0 ? tenGod(p.dayMaster, dae.list[cur].pillar[0]) : null

  return (
    <div className="res-block flow">
      <p className="res-label">{t('運気の流れ', '운의 흐름')}</p>

      <p className="flow-sub">{t('大運(10年ごとの大きな流れ)', '대운(10년 단위의 큰 흐름)')}</p>
      {dae ? (
        <>
          <p className="flow-note">
            {dae.forward ? t('順行', '순행') : t('逆行', '역행')}
            {' ・ '}
            {t(`最初の大運は${age(dae.first)}から`, `첫 대운은 ${age(dae.first)}부터`)}
          </p>
          <ol className="daeun" aria-label={t('大運の一覧', '대운 목록')}>
            {dae.list.map((d, i) => (
              <li key={i} className={i === cur ? 'on' : undefined} aria-current={i === cur ? 'true' : undefined}>
                <small>{age(d.from)}〜</small>
                <b>{d.pillar}</b>
                <small>{bk.tenGodName(tenGod(p.dayMaster, d.pillar[0]))}</small>
              </li>
            ))}
          </ol>
          {curGod ? (
            <p className="flow-text">
              <b>{t('いまの大運', '지금의 대운')} {dae.list[cur].pillar}</b>
              {t('(', '(')}
              {bk.tenGodName(curGod)}
              {t(')：', ')：')}
              {bk.tenGod(curGod).body}
            </p>
          ) : (
            <p className="flow-text">{t('まだ最初の大運に入る前です(生まれ月の流れの時期)。', '아직 첫 대운에 들어가기 전입니다(태어난 달의 흐름 시기).')}</p>
          )}
        </>
      ) : (
        <p className="flow-note">{t('フォームで性別を選ぶと、大運も表示されます。', '폼에서 성별을 선택하면 대운도 표시됩니다.')}</p>
      )}

      <p className="flow-sub">{t('歳運(その年の流れ・立春で切り替わり)', '세운(그 해의 흐름·입춘에 바뀜)')}</p>
      <div className="seun">
        {seuns.map((s) => (
          <div key={s.year} className="seun-card">
            <p>
              <b>{s.year}{t('年', '년')} {s.pillar}</b>
              <span className="tg">{bk.tenGodName(s.god)}</span>
            </p>
            <p className="flow-text">{bk.tenGod(s.god).body}</p>
            <p className="flow-note">
              {t('日干の十二運星', '일간의 십이운성')}: {lang === 'ko' ? STAGE_KO[s.stage] : s.stage}({STAGE_TEXT[s.stage][lang]})
            </p>
            {SEUN_RELATION[s.relation] && <p className="flow-note">{SEUN_RELATION[s.relation]![lang]}</p>}
          </div>
        ))}
      </div>
      <p className="flow-foot">{t('※ 傾向を読むヒントです。出来事を断定するものではありません。', '※ 경향을 읽는 힌트이며 일어날 일을 단정하지 않습니다.')}</p>
    </div>
  )
}
