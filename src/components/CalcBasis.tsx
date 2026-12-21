import { bank } from '../data/bank'
import { useT } from '../lib/i18n'
import { correctionOf, setsuNoteOf, type BirthSummary } from '../lib/basis'
import { tenGod, type Pillars } from '../lib/koyomi'

const hm = (h: number, m: number) => `${h}:${String(m).padStart(2, '0')}`

/** 入力の要約と、計算の基準(時刻補正・節入り・23時台の扱い)。計算結果は変えず、前提を示すだけ */
export function CalcBasis({ birth, p }: { birth: BirthSummary; p: Pillars }) {
  const { lang, t } = useT()
  const bk = bank(lang)
  const c = correctionOf(birth)
  const note = setsuNoteOf(birth)
  const known = birth.hour !== undefined
  const lateNight = p.lateZiApplied === true
  const jo = birth.lateZi === 'jo'
  const gods: [string, string][] = [
    [t('年干', '년간'), p.year[0]],
    [t('月干', '월간'), p.month[0]],
    ...(p.hour ? ([[t('時干', '시간'), p.hour[0]]] as [string, string][]) : []),
  ]

  return (
    <div className="calc-basis">
      <p className="basis-line">
        <b>{t('入力', '입력')}</b>
        {birth.year}{t('年', '년 ')}{birth.month}{t('月', '월 ')}{birth.day}{t('日', '일')}
        {t('(新暦)', '(양력)')}{' '}
        {birth.lunar && (
          <span className="basis-lunar">
            {t(`旧暦${birth.lunar.year}年${birth.lunar.leap ? '閏' : ''}${birth.lunar.month}月${birth.lunar.day}日から変換 `, `음력 ${birth.lunar.year}년 ${birth.lunar.leap ? '윤' : ''}${birth.lunar.month}월 ${birth.lunar.day}일에서 변환 `)}
          </span>
        )}
        {known ? hm(birth.hour!, birth.minute ?? 0) : t('時刻不明', '시각 모름')}
        {' ・ '}
        {birth.prefecture}
      </p>
      {known ? (
        <p className="basis-line">
          <b>{t('真太陽時', '진태양시')}</b>
          {c.offsetMin === 0
            ? t('補正なし(東経135°)', '보정 없음(동경 135°)')
            : t(
                `出生地の経度と均時差で${c.offsetMin > 0 ? '+' : '−'}${Math.abs(c.offsetMin)}分補正 → ${hm(c.corrected!.hour, c.corrected!.minute)}`,
                `출생지 경도와 균시차로 ${c.offsetMin > 0 ? '+' : '−'}${Math.abs(c.offsetMin)}분 보정 → ${hm(c.corrected!.hour, c.corrected!.minute)}`,
              )}
          {c.dayShift !== 0 &&
            t(
              `(日付が${c.dayShift < 0 ? '前日' : '翌日'}の${c.corrected!.month}月${c.corrected!.day}日になるため、日柱もその日で計算)`,
              `(날짜가 ${c.dayShift < 0 ? '전날' : '다음날'} ${c.corrected!.month}월 ${c.corrected!.day}일이 되어 일주도 그날로 계산)`,
            )}
        </p>
      ) : (
        <p className="basis-line">
          <b>{t('時柱', '시주')}</b>
          {t('出生時刻が不明のため算出していません(年柱・月柱は正午として判定)', '출생 시각을 몰라 산출하지 않았습니다(연주·월주는 정오로 판정)')}
        </p>
      )}
      {lateNight && (
        <p className="basis-note">
          {jo
            ? t(
                '23時台の生まれは「朝子時」の方式(日柱を翌日に進める)で計算しています。時柱は子の刻で、時干は翌日の日干を基準にします。',
                '23시대 출생은 조자시 방식(일주를 다음 날로 넘김)으로 계산했습니다. 시주는 자시이며 시간(時干)은 다음 날 일간 기준입니다.',
              )
            : t(
                '23時台の生まれは「夜子時」の方式で計算しています。日柱はその日のまま、時柱は子の刻で、時干は翌日の日干を基準にします。流派によっては日柱を翌日とするため、他の鑑定と異なる場合があります。',
                '23시대 출생은 야자시 방식으로 계산했습니다. 일주는 그날 그대로, 시주는 자시이며 시간(時干)은 다음 날 일간 기준입니다. 유파에 따라 일주를 다음 날로 보므로 다른 풀이와 다를 수 있습니다.',
              )}
        </p>
      )}
      {note && (
        <p className="basis-note">
          {note.kind === 'near'
            ? t(
                `${note.name}の節入り(${hm(note.hour, note.minute)}頃)に近い出生です(差${note.minutes}分)。${note.estimated ? '節入り時刻は計算式による推定で最大2分ほどずれることがあり、' : ''}出生時刻が少し違うと月柱が変わる可能性があります。`,
                `${note.name} 절입(${hm(note.hour, note.minute)}경)에 가까운 출생입니다(차이 ${note.minutes}분). ${note.estimated ? '절입 시각은 계산식 추정이라 최대 2분 정도 오차가 있을 수 있고, ' : ''}출생 시각이 조금 다르면 월주가 바뀔 수 있습니다.`,
              )
            : t(
                `この日は${note.name}の節入り(${hm(note.hour, note.minute)}頃)です。出生時刻が不明なため、正午として月柱を判定しています。`,
                `이 날은 ${note.name} 절입(${hm(note.hour, note.minute)}경)입니다. 출생 시각을 몰라 정오로 월주를 판정했습니다.`,
              )}
        </p>
      )}
      <details>
        <summary>{t('計算の基準を見る', '계산 기준 보기')}</summary>
        <ul>
          <li>{t('生年月日は新暦(西暦)で受け付け、出生地の経度と均時差(太陽の動きによる±16分ほどのずれ)で真太陽時に補正して日柱・時柱を出します。', '생년월일은 양력으로 받고, 출생지 경도와 균시차(태양 운동에 의한 ±16분 정도의 차이)로 진태양시를 보정해 일주·시주를 구합니다.')}</li>
          <li>
            {t(
              '年柱・月柱は、立春などの節入りの日時で切り替えます(国立天文台の暦要項。2004〜2027年は公表値、それ以外は計算式)。',
              '연주·월주는 입춘 등 절입 일시로 바꿉니다(국립천문대 역요항. 2004~2027년은 공표값, 그 외는 계산식).',
            )}
          </li>
          <li>
            {t(
              '十神(天干): ',
              '십신(천간): ',
            )}
            {t('日干', '일간')} {p.dayMaster}
            {gods.map(([label, stem]) => ` ・ ${label} ${stem}=${bk.tenGodName(tenGod(p.dayMaster, stem))}`).join('')}
          </li>
        </ul>
      </details>
    </div>
  )
}
