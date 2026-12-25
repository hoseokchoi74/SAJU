import { PREFECTURES } from '../data/content'
import { useT } from '../lib/i18n'
import { leapMonthOf, lunarMonthDays } from '../lib/lunar'
import type { PersonState } from '../lib/person'

const years = Array.from({ length: 2026 - 1930 + 1 }, (_, i) => 2026 - i)
const range = (n: number, from = 1) => Array.from({ length: n }, (_, i) => i + from)

/** 一人分の入力欄(BirthForm と同じ項目)。値は親が持つ */
export function PersonFields({ title, value, onChange }: { title: string; value: PersonState; onChange: (v: PersonState) => void }) {
  const { t } = useT()
  const set = <K extends keyof PersonState>(k: K, v: PersonState[K]) => onChange({ ...value, [k]: v })
  const isLunar = value.cal === 'lunar'
  const leapHere = isLunar && leapMonthOf(value.y) === value.m
  const maxDay = isLunar ? lunarMonthDays(value.y, value.m, leapHere && value.leap) || 30 : new Date(value.y, value.m, 0).getDate()

  return (
    <fieldset className="person-fields">
      <legend>{title}</legend>
      <div className="field-row">
        <div className="date-field">
          <span>{t('生年月日', '생년월일')}</span>
          <div className="cal-switch" role="group" aria-label={t('暦の種類', '달력 종류')}>
            <button type="button" className={!isLunar ? 'on' : ''} aria-pressed={!isLunar} onClick={() => set('cal', 'solar')}>{t('新暦', '양력')}</button>
            <button type="button" className={isLunar ? 'on' : ''} aria-pressed={isLunar} onClick={() => set('cal', 'lunar')}>{t('旧暦', '음력')}</button>
          </div>
          <div className="date-selects">
            <select value={value.y} onChange={(e) => set('y', +e.target.value)} aria-label={t('年', '년')}>
              {years.map((v) => <option key={v} value={v}>{v}{t('年', '년')}</option>)}
            </select>
            <select value={value.m} onChange={(e) => set('m', +e.target.value)} aria-label={t('月', '월')}>
              {range(12).map((v) => <option key={v} value={v}>{v}{t('月', '월')}</option>)}
            </select>
            <select value={Math.min(value.d, maxDay)} onChange={(e) => set('d', +e.target.value)} aria-label={t('日', '일')}>
              {range(maxDay).map((v) => <option key={v} value={v}>{v}{t('日', '일')}</option>)}
            </select>
          </div>
          {leapHere && (
            <label className="leap-check">
              <input type="checkbox" checked={value.leap} onChange={(e) => set('leap', e.target.checked)} />
              {t('閏月(うるう月)', '윤달')}
            </label>
          )}
        </div>
      </div>
      <div className="field-row two">
        <label>
          <span>{t('生まれた時刻(時柱は点数に使いません)', '태어난 시각(시주는 점수에 쓰지 않음)')}</span>
          <select value={value.h} onChange={(e) => set('h', +e.target.value)}>
            <option value={-1}>{t('わからない', '모름')}</option>
            {range(24, 0).map((v) => <option key={v} value={v}>{v}{t('時台', '시대')}</option>)}
          </select>
        </label>
        <label>
          <span>{t('出生地', '출생지')}</span>
          <select value={value.pref} onChange={(e) => set('pref', +e.target.value)}>
            {PREFECTURES.map(([ja, , ko], i) => <option key={ja} value={i}>{t(ja, ko)}</option>)}
          </select>
        </label>
      </div>
      {value.h === 23 && (
        <div className="field-row">
          <label>
            <span>{t('23時台の扱い', '23시대 처리')}</span>
            <select value={value.lateZi} onChange={(e) => set('lateZi', e.target.value as 'yaja' | 'jo')}>
              <option value="yaja">{t('夜子時(日柱はその日のまま・標準)', '야자시(일주는 그날 그대로·기본)')}</option>
              <option value="jo">{t('朝子時(日柱を翌日に進める)', '조자시(일주를 다음 날로 넘김)')}</option>
            </select>
          </label>
        </div>
      )}
    </fieldset>
  )
}
