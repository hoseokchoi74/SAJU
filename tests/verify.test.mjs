// 사주 계산 검증(P0-3). 엔진은 그대로 두고, tests/oracle.mjs의 독립 계산과 비교한다.
// 한계: 외부 만세력 자료와의 대조는 아직 하지 않았다(docs/CALC_VERIFICATION.md 참고).
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lunarToSolar, solarToLunar } from '@fullstackfamily/manseryeok'
import { equationOfTimeMin, getDayInfo, getPillars } from '../src/lib/koyomi.ts'
import { solarLongitude } from '../src/lib/sekki.ts'
import { corrected, dayHour, dayPillar, jdn, NAOJ_YEARS, naojSetsu, pillarsOracle } from './oracle.mjs'

/** 라이브러리 음력 표에 빠진 날짜(알려진 결함, docs/CALC_VERIFICATION.md 3절). 고쳐지면 아래 테스트가 알려준다 */
const KNOWN_BROKEN = '1956-12-31'
const ymd = (y, m, d) => `${y}-${m}-${d}`
const pad = (v) => String(v).padStart(2, '0')
const daysOf = (y, m) => new Date(y, m, 0).getDate()

const LON = { 도쿄: 139.69, 오사카: 135.52, 나하: 127.68, 삿포로: 141.35, 후쿠오카: 130.4, 서울: 126.98, 부산: 129.08, 해외모름: 135 }
const at = (year, month, day, hour, minute, longitude = 135) => ({ year, month, day, hour, minute, longitude })

/** 기대값: 2004~2027은 네 기둥 전부, 그 밖은 일주·시주만(연·월주는 비교하지 않음) */
function expected(input) {
  const full = pillarsOracle(input)
  if (full) return full
  if (input.hour === undefined) return { day: dayPillar(input.year, input.month, input.day), hour: null }
  const c = corrected(input.year, input.month, input.day, input.hour, input.minute ?? 0, input.longitude)
  return dayHour(c, input.lateZi)
}
function check(input, label = JSON.stringify(input)) {
  const e = getPillars(input)
  const x = expected(input)
  for (const k of Object.keys(x)) assert.equal(e[k], x[k], `${label} ${k}: 엔진 ${e[k]} / 독립계산 ${x[k]}`)
}

test('일주: 1930~2030년 전 일자가 JDN 공식과 일치(음력 표 결함 1일 제외)', () => {
  let n = 0
  for (let y = 1930; y <= 2030; y++)
    for (let m = 1; m <= 12; m++)
      for (let d = 1; d <= daysOf(y, m); d++) {
        if (ymd(y, m, d) === KNOWN_BROKEN) continue
        assert.equal(getDayInfo(y, m, d).dayPillar, dayPillar(y, m, d), ymd(y, m, d))
        n++
      }
  assert.equal(n, 36889)
})

test('문헌으로 알려진 값: 2000-01-01 正午 = 己卯年 丙子月 戊午日 戊午時 / 1949-10-01 = 甲子日', () => {
  const p = getPillars(at(2000, 1, 1, 12, 0))
  assert.deepEqual([p.year, p.month, p.day, p.hour], ['己卯', '丙子', '戊午', '戊午'])
  assert.equal(getPillars(at(1949, 10, 1)).day, '甲子')
})

test('절입 전후: NAOJ 2004~2027의 288개 절입 ±2분(연·월·일·시주 전부)', () => {
  let n = 0
  for (const y of NAOJ_YEARS)
    for (const s of naojSetsu(y))
      for (const dm of [-2, 2]) {
        const j = new Date(s.jstMs + dm * 60000)
        const input = at(j.getUTCFullYear(), j.getUTCMonth() + 1, j.getUTCDate(), j.getUTCHours(), j.getUTCMinutes())
        if (!pillarsOracle(input)) continue // 2004년 첫 절입 전(2003 표 없음)
        check(input)
        n++
      }
  assert.ok(n >= 570, `검증한 건수 ${n}`)
})

test('시주: 2010년 전 일자 × 24시간(오서둔, 23시대는 子시·간은 다음 날 기준)', () => {
  let n = 0
  for (let m = 1; m <= 12; m++)
    for (let d = 1; d <= daysOf(2010, m); d++)
      for (let h = 0; h < 24; h++) {
        check(at(2010, m, d, h, 0))
        n++
      }
  assert.equal(n, 365 * 24)
})

test('23시대 규칙 고정(만세력 사이트 대조): 야자시=일주 당일·시간(時干)은 다음 날 기준, 조자시=일주도 다음 날', () => {
  const late = getPillars(at(1990, 5, 10, 23, 30))
  const jo = getPillars({ ...at(1990, 5, 10, 23, 30), lateZi: 'jo' })
  const next = getPillars(at(1990, 5, 11, 0, 30))
  assert.deepEqual([late.day, late.hour, late.lateZiApplied], ['乙亥', '戊子', true]) // 사이트(야자시 ON)와 일치
  assert.deepEqual([jo.day, jo.hour], ['丙子', '戊子']) // 사이트(야자시 OFF)와 일치
  assert.equal(next.day, '丙子')
  assert.equal(next.hour, '戊子')
  assert.equal(getPillars(at(1990, 5, 10, 22, 30)).lateZiApplied, undefined)
})

test('균시차: 독립 공식(Spencer 1971)과 1분 이내, 알려진 값과 일치', () => {
  let max = 0
  for (let m = 1; m <= 12; m++)
    for (let d = 1; d <= daysOf(2021, m); d++) {
      const N = Math.round((Date.UTC(2021, m - 1, d) - Date.UTC(2021, 0, 1)) / 86400000) + 1
      const B = (2 * Math.PI * (N - 1)) / 365
      const spencer = 229.18 * (0.000075 + 0.001868 * Math.cos(B) - 0.032077 * Math.sin(B) - 0.014615 * Math.cos(2 * B) - 0.040849 * Math.sin(2 * B))
      max = Math.max(max, Math.abs(equationOfTimeMin(2021, m, d) - spencer))
    }
  console.log(`  균시차 차이(Meeus − Spencer) 최대 ${max.toFixed(2)}분`)
  assert.ok(max < 1.0, `${max}`)
  // 천문연감의 대표값: 11월 초 약 +16.4분(최대), 2월 중순 약 −14.2분(최소), 4/15·6/13·9/1·12/25 부근 0
  assert.ok(Math.abs(equationOfTimeMin(2021, 11, 3) - 16.4) < 0.4)
  assert.ok(Math.abs(equationOfTimeMin(2021, 2, 11) + 14.2) < 0.4)
  for (const [m, d] of [[4, 15], [6, 13], [9, 1], [12, 25]]) assert.ok(Math.abs(equationOfTimeMin(2021, m, d)) < 0.8, `${m}/${d}`)
})

test('lateZi=jo: 23시대 전수 비교(2010년 365일)', () => {
  for (let m = 1; m <= 12; m++)
    for (let d = 1; d <= daysOf(2010, m); d++) check({ ...at(2010, m, d, 23, 15), lateZi: 'jo' })
})

test('출생지 경도 보정: 8개 지역 × 날짜 경계 시각', () => {
  for (const [name, lon] of Object.entries(LON))
    for (const [h, mi] of [[0, 5], [0, 40], [23, 20], [23, 55], [12, 0]]) {
      check(at(2015, 6, 15, h, mi, lon), `${name} ${h}:${pad(mi)}`)
      check(at(2000, 1, 1, h, mi, lon), `${name}(연초) ${h}:${pad(mi)}`)
    }
})

/** 경계 조건 케이스 30개 이상(지시서 4.2). 절입·자시·윤달·시간 미상·한국/일본·여러 경도·연말연초·윤일 */
const NAMED = {
  '입춘 직전 2024(17:27)': at(2024, 2, 4, 17, 20), '입춘 직후 2024': at(2024, 2, 4, 17, 35),
  '입춘 직전 2026': at(2026, 2, 4, 5, 0), '입춘 직후 2026': at(2026, 2, 4, 6, 0),
  '입춘 당일 시각 미상 2025': at(2025, 2, 3, undefined),
  '경칩 직전 2025(17:07)': at(2025, 3, 5, 17, 0), '경칩 직후': at(2025, 3, 5, 17, 15),
  '대설(자월 시작) 전후 A': at(2026, 12, 7, 0, 0), '대설(자월 시작) 전후 B': at(2026, 12, 7, 23, 0),
  '소한 전후(연초 월주)': at(2027, 1, 5, 12, 0),
  '자시 22:59': at(1990, 5, 10, 22, 59), '자시 23:00': at(1990, 5, 10, 23, 0), '자시 23:30': at(1990, 5, 10, 23, 30),
  '자시 00:00': at(1990, 5, 11, 0, 0), '자시 00:30': at(1990, 5, 11, 0, 30), '자시 01:00': at(1990, 5, 11, 1, 0),
  '윤달 출생(2020 윤4월 1일)': at(2020, 5, 23, 10, 0), '윤달 출생(2020 윤4월 말일 근처)': at(2020, 6, 20, 10, 0),
  '윤달 출생(2023 윤2월)': at(2023, 3, 22, 8, 0), '윤달 출생(2025 윤6월)': at(2025, 8, 10, 15, 0),
  '시간 미상(도쿄)': at(1985, 8, 15, undefined, undefined, LON.도쿄), '시간 미상(서울)': at(1985, 8, 15, undefined, undefined, LON.서울),
  '시간 미상(해외)': at(1985, 8, 15, undefined, undefined, LON.해외모름),
  '일본 출생(도쿄) 정오': at(1985, 8, 15, 12, 0, LON.도쿄), '일본 출생(오사카) 정오': at(1985, 8, 15, 12, 0, LON.오사카),
  '일본 출생(나하) 자정 직후 → 전날': at(2000, 1, 1, 0, 10, LON.나하), '일본 출생(삿포로) 23:50 → 다음날': at(2000, 1, 1, 23, 50, LON.삿포로),
  '한국 출생(서울) 0:20 → 전날': at(2012, 3, 3, 0, 20, LON.서울), '한국 출생(부산) 23:50': at(2012, 3, 3, 23, 50, LON.부산),
  '한국 출생(서울) 12:00': at(1995, 11, 7, 12, 0, LON.서울),
  '연말 23:59(삿포로 → 연초)': at(2010, 12, 31, 23, 59, LON.삿포로), '연초 00:01(나하 → 연말)': at(2011, 1, 1, 0, 1, LON.나하),
  '윤일 2000-02-29': at(2000, 2, 29, 9, 0, LON.도쿄), '윤일 2024-02-29 23:50': at(2024, 2, 29, 23, 50, LON.삿포로),
  '선택 가능 최소 연도 1930': at(1930, 1, 1, 6, 0, LON.도쿄), '최신 연도 2026-12-31': at(2026, 12, 31, 23, 0, LON.도쿄),
  '1990-03-05 경칩 전후(범위 밖 연도, 일·시주만)': at(1990, 3, 5, 12, 0),
}
test(`경계 조건 케이스 ${Object.keys(NAMED).length}개`, () => {
  assert.ok(Object.keys(NAMED).length >= 30)
  for (const [name, input] of Object.entries(NAMED)) check(input, name)
})

test('음력·윤달 표(manseryeok): 알려진 윤달 시작/끝 날짜', () => {
  const lunar = (y, m, d) => solarToLunar(y, m, d).lunar
  // [윤달 첫날, 그 전날, 윤달 마지막 날, 그 다음날]
  for (const [lm, first, before, last, after] of [
    [4, [2020, 5, 23], [2020, 5, 22], [2020, 6, 20], [2020, 6, 21]],
    [2, [2023, 3, 22], [2023, 3, 21], [2023, 4, 19], [2023, 4, 20]],
    [6, [2025, 7, 25], [2025, 7, 24], [2025, 8, 22], [2025, 8, 23]],
  ]) {
    assert.deepEqual([lunar(...first).month, lunar(...first).day, lunar(...first).isLeapMonth], [lm, 1, true])
    assert.equal(lunar(...before).isLeapMonth, false)
    assert.equal(lunar(...last).isLeapMonth, true)
    assert.equal(lunar(...after).isLeapMonth, false)
  }
})

test('음력→양력(lunarToSolar): 성공한 변환은 모두 정확하고, 실패는 음력 11·12월(양력은 다음 해)에만 생긴다', () => {
  // D3(음력 입력)은 lunarToSolar를 그대로 쓰지 않고 solarToLunar로 역탐색해야 한다(docs/CALC_VERIFICATION.md 3절)
  let ok = 0, failed = 0
  for (let y = 1930; y <= 2030; y++)
    for (let m = 1; m <= 12; m++)
      for (let d = 1; d <= daysOf(y, m); d++) {
        if (ymd(y, m, d) === KNOWN_BROKEN) continue
        const l = solarToLunar(y, m, d).lunar
        let s
        try {
          s = lunarToSolar(l.year, l.month, l.day, l.isLeapMonth).solar
        } catch {
          assert.ok((l.month === 11 || l.month === 12) && l.year === y - 1, `예상 밖 실패 ${ymd(y, m, d)} (음력 ${l.year}/${l.month}/${l.day})`)
          failed++
          continue
        }
        assert.deepEqual([s.year, s.month, s.day], [y, m, d], ymd(y, m, d))
        ok++
      }
  console.log(`  lunarToSolar: 정확 ${ok}일, 오류 ${failed}일`)
  assert.ok(ok > 33000)
})

test('절입 시각 오차: 계산식(2004년 이전 출생에 사용)과 NAOJ 표의 차이를 측정한다', () => {
  const RATE = 360 / (365.2422 * 1440) // 도/분
  let max = 0, sum = 0, n = 0
  for (const y of NAOJ_YEARS)
    for (const s of naojSetsu(y)) {
      const target = (285 + 30 * s.k) % 360
      const ut = s.jstMs - 9 * 3600000
      const dl = ((solarLongitude(ut / 86400000 + 2440587.5) - target + 540) % 360) - 180
      const residual = 0.54 - dl / RATE // sekki.ts가 쓰는 보정(+0.54분)을 반영한 예측 − 실제(분)
      max = Math.max(max, Math.abs(residual))
      sum += Math.abs(residual)
      n++
    }
  console.log(`  절입 오차(계산식 − NAOJ): 평균 ${(sum / n).toFixed(1)}분, 최대 ${max.toFixed(1)}분, ${n}건`)
  assert.ok(max < 3, `최대 오차 ${max.toFixed(1)}분`)
})

test('1956-12-31: 라이브러리는 처리하지 못하지만(알려진 결함) getPillars는 JDN 대체 계산으로 정상 결과를 낸다', () => {
  // 라이브러리 결함이 고쳐지면 첫 assert가 실패한다 → 대체 계산은 그대로 두되 이 문구와 KNOWN_BROKEN 제외를 정리
  assert.throws(() => solarToLunar(1956, 12, 31), /Invalid solar date/)
  assert.equal(dayPillar(1956, 12, 31), '壬申')
  for (const input of [at(1956, 12, 31, 12, 0), at(1956, 12, 31, 23, 30), at(1957, 1, 1, 0, 10, LON.나하), { year: 1956, month: 12, day: 31, longitude: 135 }]) check(input)
  assert.equal(getPillars(at(1956, 12, 31, 12, 0)).day, '壬申')
  // 1956-12-30·1957-01-01 등 이웃 날짜도 정상
  for (const d of [[1956, 12, 30], [1957, 1, 1]]) check(at(d[0], d[1], d[2], 9, 0))
})
