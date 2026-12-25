import { PEACH, REL } from './daily'
import type { Purpose, PurposePart } from '../lib/purpose'

type Lang = 'ja' | 'ko'
type Pair = { ja: string; ko: string }

export const PURPOSE_LABEL: Record<Purpose, Pair> = {
  contract: { ja: '契約・申込', ko: '계약·신청' },
  marriage: { ja: '入籍・結婚', ko: '혼인신고·결혼' },
  move: { ja: '引っ越し', ko: '이사' },
  car: { ja: '納車・大きな買い物', ko: '차 인도·큰 구매' },
  wallet: { ja: '財布の購入・使い始め', ko: '지갑 구입·사용 시작' },
  travel: { ja: '旅行・出発', ko: '여행·출발' },
  love: { ja: '告白・デート', ko: '고백·데이트' },
}

// 目的ごとの補足(固定文)。借入れの注意は契約・納車で必ず出す。
export const PURPOSE_NOTE: Partial<Record<Purpose, Pair>> = {
  contract: { ja: '一粒万倍日は「始めたことが増える」日です。借入れ・ローンの契約は慎重に。', ko: '一粒万倍日은 "시작한 것이 늘어나는" 날입니다. 대출·할부 계약은 신중하게.' },
  car: { ja: '一粒万倍日は「始めたことが増える」日です。借入れ・ローンの契約は慎重に。', ko: '一粒万倍日은 "시작한 것이 늘어나는" 날입니다. 대출·할부 계약은 신중하게.' },
}

const ROKUYO: Record<string, Pair> = {
  大安: { ja: '大安。何事にも向くとされる日。', ko: '大安. 무슨 일에든 어울린다는 날.' },
  友引: { ja: '友引。人とのご縁に向くとされる日。', ko: '友引. 사람과의 인연에 어울린다는 날.' },
  先勝: { ja: '先勝。早めに動くと吉とされる日。', ko: '先勝. 일찍 움직이면 길하다는 날.' },
  赤口: { ja: '赤口。避けられやすい日。', ko: '赤口. 꺼리는 경우가 많은 날.' },
  仏滅: { ja: '仏滅。避けられやすい日。', ko: '仏滅. 꺼리는 경우가 많은 날.' },
}

const TORA: Partial<Record<Purpose, Pair>> = {
  travel: { ja: '寅の日。「千里を行き千里を帰る」とされ、旅に向く日。', ko: '寅の日. "천리를 가서 천리를 돌아온다"고 하여 여행에 어울리는 날.' },
  marriage: { ja: '寅の日。「帰ってくる」とされ、入籍には避けられがちな日。', ko: '寅の日. "돌아온다"고 하여 혼인신고에는 꺼리는 날.' },
}
const TORA_DEFAULT: Pair = { ja: '寅の日。金運に縁があるとされる日。', ko: '寅の日. 금운과 인연이 있다는 날.' }

const SENJITSU: Record<string, Pair> = {
  天赦日: { ja: '天赦日。年に数回しかない最上の吉日。', ko: '天赦日. 1년에 몇 번 없는 최상의 길일.' },
  一粒万倍日: { ja: '一粒万倍日。始めたことが実を結びやすいとされる日。', ko: '一粒万倍日. 시작한 일이 결실을 맺기 쉽다는 날.' },
  巳の日: { ja: '巳の日。金運・財運に縁があるとされる日。', ko: '巳の日. 금운·재운과 인연이 있다는 날.' },
  己巳の日: { ja: '己巳の日。巳の日の中でも最上の金運日とされる日。', ko: '己巳の日. 巳の日 중에서도 최상의 금운일이라는 날.' },
}

const FUJOJU: Pair = { ja: '不成就日。何事も成就しにくいとされる日。', ko: '不成就日. 무슨 일이든 이루어지기 어렵다는 날.' }

/** 根拠の固定文。根拠が無ければ文は作らない。 */
export function purposeReason(x: PurposePart, purpose: Purpose, lang: Lang): string {
  if (x.kind === 'rokuyo') return ROKUYO[x.key][lang]
  if (x.kind === 'senjitsu') return x.key === '寅の日' ? (TORA[purpose] ?? TORA_DEFAULT)[lang] : SENJITSU[x.key][lang]
  if (x.kind === 'fujoju') return FUJOJU[lang]
  if (x.kind === 'peach') return PEACH[lang]
  return REL[x.key][lang]
}
