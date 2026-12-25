import { useMemo } from 'react'
import { bank } from '../data/bank'
import { birthYears, ZODIAC } from '../data/content'
import { useT } from '../lib/i18n'
import { CATEGORIES, getZodiacCategoryRanking, type Category } from '../lib/koyomi'
import { hasMonth, pathOf, type YM } from '../routes'

export type RankView = 'all' | Category

const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(5 - n)

/** 総合 / 金運 / 恋愛運 / 仕事運 / 健康運 / 人間関係 の切り替え(画面内だけ。URLは増やさない) */
export function CategoryTabs({ value, onChange }: { value: RankView; onChange: (v: RankView) => void }) {
  const { lang, t } = useT()
  const bk = bank(lang)
  const views: RankView[] = ['all', ...CATEGORIES]
  return (
    <div className="tabs small cat-tabs" role="tablist" aria-label={t('運勢の種類', '운세 종류')}>
      {views.map((v) => (
        <button key={v} type="button" role="tab" aria-selected={value === v} className={value === v ? 'tab on' : 'tab'} onClick={() => onChange(v)}>
          {v === 'all' ? t('総合', '종합') : bk.categoryLabel(v)}
        </button>
      ))}
    </div>
  )
}

/** 運勢別ランキング。点数は個人の月運と同じ表を使い、根拠(月の十神・月の支との関係)を添える */
export function CategoryList({ ym, category }: { ym: YM; category: Category }) {
  const { lang, t } = useT()
  const bk = bank(lang)
  const rows = useMemo(() => getZodiacCategoryRanking(ym.year, ym.month), [ym.year, ym.month])
  const ranked = [...rows].sort((a, b) => a.rank[category] - b.rank[category])
  const seed = ym.year * 12 + ym.month

  return (
    <>
      {category === 'health' && (
        <p className="cat-note">{t('健康運は「ケアのヒント」です。順位は目安で、体調に不安があるときは医療機関にご相談ください。', '건강운은 「케어 힌트」입니다. 순위는 참고용이며, 몸이 걱정될 때는 의료기관과 상담하세요.')}</p>
      )}
      <ol className="rank-grid static cat-rank">
        {ranked.map((r) => {
          const zd = ZODIAC[r.branch]
          const rank = r.rank[category]
          const star = r.stars[category]
          return (
            <li key={r.branch} className={rank <= 3 ? `rank-card top top${rank}` : 'rank-card'}>
              <div className="rank-head">
                <span className="rank-no">{rank}<small>{t('位', '위')}</small></span>
                <span className="zodiac-seal">{zd.kanji}</span>
                <span className="rank-name">
                  <b>
                    {t(`${zd.kanji}(${zd.yomi})年`, `${zd.ko}(${zd.kanji})`)}
                    {lang === 'ja' && zd.animal !== zd.yomi && <span className="animal">{zd.animal}</span>}
                  </b>
                  <small>{birthYears(r.branch).slice(0, 4).join('・')}{t('年生まれ', '년생')}</small>
                </span>
                <span className="stars" aria-label={`${star}/5`}>{stars(star)}</span>
              </div>
              <p className="rank-line">{bk.category(category, star, seed + r.branch)}</p>
              <p className="cat-basis">
                {t('根拠', '근거')}: {t(`今月は${r.theme}の月`, `이달은 ${bk.tenGodName(r.theme)}의 달`)}
                {' ・ '}
                {r.relation === '平' ? t('月の支とは特別な関係なし', '월지와 특별한 관계 없음') : t(`月の支と「${r.relation}」`, `월지와 「${r.relation}」`)}
                {r.peach && t(' ・ 桃花の月', ' · 도화의 달')}
              </p>
              {hasMonth(ym) && (
                <a className="more" href={pathOf({ page: 'eto', branch: r.branch, ym })}>{t('詳しく見る', '자세히 보기')} →</a>
              )}
            </li>
          )
        })}
      </ol>
    </>
  )
}
