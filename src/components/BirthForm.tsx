import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { PREFECTURES } from '../data/content'
import { useT } from '../lib/i18n'
import { todayJst } from '../lib/jst'
import type { BirthSummary } from '../lib/basis'
import { leapMonthOf, lunarMonthDays, lunarToSolarDate } from '../lib/lunar'
import { getPersonalMonthly, getPillars, type Pillars } from '../lib/koyomi'
import { Result } from './Result'

const years = Array.from({ length: 2026 - 1930 + 1 }, (_, i) => 2026 - i)
const range = (n: number, from = 1) => Array.from({ length: n }, (_, i) => i + from)

export function BirthForm({ onPillars }: { onPillars?: (p: Pillars | null) => void } = {}) {
  const { t } = useT()
  const [y, setY] = useState(1990)
  const [m, setM] = useState(1)
  const [d, setD] = useState(1)
  const [h, setH] = useState(-1)
  const [pref, setPref] = useState(12) // 東京都
  const [gender, setGender] = useState<'' | 'M' | 'F'>('')
  const [lateZi, setLateZi] = useState<'yaja' | 'jo'>('yaja')
  const [result, setResult] = useState<{ p: Pillars; birth: BirthSummary } | null>(null)
  const [next, setNext] = useState(false) // false=今月, true=来月
  // 結果の四柱をホームの「目的別 開運日」へ渡す(ブラウザ内のみ。保存・送信はしない)
  useEffect(() => { onPillars?.(result?.p ?? null) }, [result, onPillars])

  const [error, setError] = useState<'future' | 'calc' | 'lunar' | null>(null)

  const [cal, setCal] = useState<'solar' | 'lunar'>('solar')
  const [leap, setLeap] = useState(false)

  const isLunar = cal === 'lunar'
  const leapHere = isLunar && leapMonthOf(y) === m // この年のこの月に閏月がある
  const useLeap = leapHere && leap
  const maxDay = isLunar ? lunarMonthDays(y, m, useLeap) || 30 : new Date(y, m, 0).getDate()

  // 既定は今月(日本時間)。今月は過ぎた日を開運日に出さない。来月はタブで切り替える。
  const month = useMemo(() => {
    if (!result) return null
    const t0 = todayJst()
    const nm = t0.month === 12 ? { year: t0.year + 1, month: 1 } : { year: t0.year, month: t0.month + 1 }
    return next ? getPersonalMonthly(result.p, nm.year, nm.month) : getPersonalMonthly(result.p, t0.year, t0.month, t0.day)
  }, [result, next])

  function submit(e: FormEvent) {
    e.preventDefault()
    const { year: ty, month: tm, day: today } = todayJst()
    let sy = y, sm = m, sd = Math.min(d, maxDay)
    let lunar: BirthSummary['lunar']
    if (isLunar) {
      const s = lunarToSolarDate({ year: y, month: m, day: sd, leap: useLeap })
      if (!s) {
        setResult(null)
        setError('lunar')
        return
      }
      lunar = { year: y, month: m, day: sd, leap: useLeap }
      sy = s.year; sm = s.month; sd = s.day
    }
    const future = sy * 10000 + sm * 100 + sd > ty * 10000 + tm * 100 + today
    setError(future ? 'future' : null)
    if (future) {
      setResult(null)
      return
    }
    const birth: BirthSummary = {
      year: sy,
      month: sm,
      day: sd,
      lunar,
      hour: h < 0 ? undefined : h,
      minute: h < 0 ? undefined : 0,
      prefecture: PREFECTURES[pref][0],
      longitude: PREFECTURES[pref][1],
      lateZi: h === 23 ? lateZi : undefined,
      gender: gender || undefined,
    }
    let p: Pillars
    try {
      p = getPillars(birth)
    } catch {
      // 暦データに欠けがある日付(1956-12-31 など)。結果を出せないことを伝える
      setResult(null)
      setError('calc')
      return
    }
    setNext(false)
    setResult({ p, birth })
  }

  return (
    <form className="birth-form" onSubmit={submit}>
      <div className="field-row">
        <div className="date-field">
          <span>{t('生年月日', '생년월일')}</span>
          <div className="cal-switch" role="group" aria-label={t('暦の種類', '달력 종류')}>
            <button type="button" className={!isLunar ? 'on' : ''} aria-pressed={!isLunar} onClick={() => setCal('solar')}>{t('新暦', '양력')}</button>
            <button type="button" className={isLunar ? 'on' : ''} aria-pressed={isLunar} onClick={() => setCal('lunar')}>{t('旧暦', '음력')}</button>
          </div>
          <div className="date-selects">
            <select value={y} onChange={(e) => setY(+e.target.value)} aria-label={t('年', '년')}>
              {years.map((v) => (
                <option key={v} value={v}>{v}{t('年', '년')}</option>
              ))}
            </select>
            <select value={m} onChange={(e) => setM(+e.target.value)} aria-label={t('月', '월')}>
              {range(12).map((v) => (
                <option key={v} value={v}>{v}{t('月', '월')}</option>
              ))}
            </select>
            <select value={Math.min(d, maxDay)} onChange={(e) => setD(+e.target.value)} aria-label={t('日', '일')}>
              {range(maxDay).map((v) => (
                <option key={v} value={v}>{v}{t('日', '일')}</option>
              ))}
            </select>
          </div>
          {leapHere && (
            <label className="leap-check">
              <input type="checkbox" checked={leap} onChange={(e) => setLeap(e.target.checked)} />
              {t('閏月(うるう月)', '윤달')}
            </label>
          )}
        </div>
      </div>
      <div className="field-row two">
        <label>
          <span>{t('生まれた時刻', '태어난 시각')}</span>
          <select value={h} onChange={(e) => setH(+e.target.value)}>
            <option value={-1}>{t('わからない', '모름')}</option>
            {range(24, 0).map((v) => (
              <option key={v} value={v}>{v}{t('時台', '시대')}</option>
            ))}
          </select>
        </label>
        <label>
          <span>{t('出生地', '출생지')}</span>
          <select value={pref} onChange={(e) => setPref(+e.target.value)}>
            {PREFECTURES.map(([ja, , ko], i) => (
              <option key={ja} value={i}>{t(ja, ko)}</option>
            ))}
          </select>
        </label>
      </div>
      <div className="field-row">
        <label>
          <span>{t('性別(大運の計算にだけ使います・任意)', '성별(대운 계산에만 사용·선택)')}</span>
          <select value={gender} onChange={(e) => setGender(e.target.value as '' | 'M' | 'F')}>
            <option value="">{t('回答しない', '답하지 않음')}</option>
            <option value="M">{t('男性', '남성')}</option>
            <option value="F">{t('女性', '여성')}</option>
          </select>
        </label>
      </div>
      {h === 23 && (
        <div className="field-row">
          <label>
            <span>{t('23時台の扱い', '23시대 처리')}</span>
            <select value={lateZi} onChange={(e) => setLateZi(e.target.value as 'yaja' | 'jo')}>
              <option value="yaja">{t('夜子時(日柱はその日のまま・標準)', '야자시(일주는 그날 그대로·기본)')}</option>
              <option value="jo">{t('朝子時(日柱を翌日に進める)', '조자시(일주를 다음 날로 넘김)')}</option>
            </select>
          </label>
        </div>
      )}
      <button className="btn-primary" type="submit">{t('無料で鑑定する', '무료로 감정하기')}</button>
      {error === 'future' && <p className="form-error" role="alert">{t('生年月日が未来の日付になっています', '생년월일이 미래 날짜입니다')}</p>}
      {error === 'lunar' && <p className="form-error" role="alert">{t('その旧暦の日付は存在しません(閏月のない年や、30日のない月ではありませんか)', '존재하지 않는 음력 날짜입니다(윤달이 없는 해이거나 30일이 없는 달이 아닌지 확인해 주세요)')}</p>}
      {error === 'calc' && (
        <p className="form-error" role="alert">
          {t('この日付(出生地の時刻補正後を含む)は暦データの都合で計算できません。生年月日か出生地を変えてお試しください。', '이 날짜(출생지 시각 보정 후 포함)는 달력 데이터 문제로 계산할 수 없습니다. 생년월일이나 출생지를 바꿔 보세요.')}
        </p>
      )}
      <p className="form-note">{t('登録不要・生年月日は保存されません', '가입 불필요 · 생년월일은 저장되지 않습니다')}</p>

      {result && month && (
        <Result p={result.p} month={month} birth={result.birth} monthTabs={{ next, onChange: setNext, flag: todayJst().day >= 20 }} />
      )}
    </form>
  )
}

