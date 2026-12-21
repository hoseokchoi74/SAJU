// 「今日」は閲覧者の端末の時計ではなく、日本時間(Asia/Tokyo)で決める。
export function todayJst(now: number = Date.now()): { year: number; month: number; day: number } {
  const d = new Date(now + 9 * 3600000)
  return { year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate() }
}

/** 日本時間の日付 'YYYY-MM-DD'(最終更新・dateModified・sitemap の lastmod に使う。UTC の日付は使わない) */
export function jstDay(now: number = Date.now()): string {
  return new Date(now + 9 * 3600000).toISOString().slice(0, 10)
}
