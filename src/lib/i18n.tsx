// 検討用の韓国語表示。本番の訪問者には見せず、開発サーバー または ?review 付きURLでのみ切り替えボタンを出す。
import { createContext, useContext } from 'react'

export type Lang = 'ja' | 'ko'

const LangContext = createContext<Lang>('ja')
export const LangProvider = LangContext.Provider

export function useT() {
  const lang = useContext(LangContext)
  return { lang, t: (ja: string, ko: string) => (lang === 'ko' ? ko : ja) }
}

// 事前レンダリング(サーバー)では window がないので常に false。クライアントではマウント後に判定する。
// 一度 ?review 付きで開けば、このブラウザではほかのページでもボタンが出る(?review=off で解除)
export const reviewEnabled = () => {
  if (typeof window === 'undefined') return false
  if (import.meta.env.DEV) return true
  try {
    const q = new URLSearchParams(window.location.search).get('review')
    if (q === 'off') localStorage.removeItem('koyomi-review')
    else if (q !== null) localStorage.setItem('koyomi-review', '1')
    return q !== 'off' && localStorage.getItem('koyomi-review') === '1'
  } catch {
    return new URLSearchParams(window.location.search).has('review')
  }
}

const KEY = 'koyomi-lang'
export function loadLang(): Lang {
  try {
    return reviewEnabled() && localStorage.getItem(KEY) === 'ko' ? 'ko' : 'ja'
  } catch {
    return 'ja'
  }
}
export function saveLang(lang: Lang) {
  try {
    localStorage.setItem(KEY, lang)
  } catch {
    /* ストレージ不可でも表示は切り替わる */
  }
}
