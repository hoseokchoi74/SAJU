// 日本語(既定)と韓国語の表示切り替え。切り替えボタンは全ての訪問者に出し、選んだ言語はこのブラウザに保存する。
import { createContext, useContext } from 'react'

export type Lang = 'ja' | 'ko'

const LangContext = createContext<Lang>('ja')
export const LangProvider = LangContext.Provider

export function useT() {
  const lang = useContext(LangContext)
  return { lang, t: (ja: string, ko: string) => (lang === 'ko' ? ko : ja) }
}

// 事前レンダリング(サーバー)では window がないので false。クライアントではマウント後に true になる。
export const reviewEnabled = () => typeof window !== 'undefined'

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
