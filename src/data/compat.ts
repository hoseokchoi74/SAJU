import type { Compat, CompatKind, FactorKey } from '../lib/compat'
import type { Element, TenGod } from '../lib/koyomi'

type Lang = 'ja' | 'ko'
type Pair = { ja: string; ko: string }
type Tiers = [high: Pair, mid: Pair, low: Pair]

export const FACTOR_LABEL: Record<FactorKey, Pair> = {
  heart: { ja: '気持ちの通じやすさ', ko: '마음의 통함' },
  life: { ja: '暮らしのリズム', ko: '생활 리듬' },
  value: { ja: '価値観・縁', ko: '가치관·인연' },
  balance: { ja: '補い合い', ko: '서로 보완' },
  charm: { ja: '魅力・刺激', ko: '매력·자극' },
}

// 傾向を示す固定文。吉凶や将来の出来事は断定しない(P3-3 / D9-6)。★4以上 / ★3 / ★2 の順
const TEXT: Record<CompatKind, Record<FactorKey, Tiers>> = {
  love: {
    heart: [
      { ja: '言葉にしなくても気持ちが伝わりやすい二人。素直に伝えると、さらに深まります。', ko: '말하지 않아도 마음이 전해지기 쉬운 두 사람. 솔직하게 전하면 더 깊어집니다.' },
      { ja: '気持ちはおおむね通じるタイプ。ときどき言葉にして確かめると安心です。', ko: '마음은 대체로 통하는 타입. 가끔 말로 확인하면 안심됩니다.' },
      { ja: '感じ方や伝え方が違いやすい二人。結論を急がず、相手の言い分を最後まで聞くのがコツです。', ko: '느끼는 방식과 전하는 방식이 다르기 쉬운 두 사람. 결론을 서두르지 말고 상대 말을 끝까지 들어 보세요.' },
    ],
    life: [
      { ja: '生活のペースや居心地が合いやすく、一緒にいて自然体でいられます。', ko: '생활 속도와 편안함이 잘 맞아 함께 있으면 자연스럽습니다.' },
      { ja: '大きなズレはなく、お互いの習慣を少し譲り合えばうまくいきます。', ko: '큰 어긋남은 없고, 서로의 습관을 조금씩 양보하면 잘 맞습니다.' },
      { ja: '生活リズムや暮らし方に違いが出やすい二人。ルールを軽く決めておくと摩擦が減ります。', ko: '생활 리듬과 방식에 차이가 나기 쉬운 두 사람. 가볍게 규칙을 정해 두면 마찰이 줄어듭니다.' },
    ],
    value: [
      { ja: '大切にしたいものが近く、縁の深さを感じやすい関係です。', ko: '소중히 여기는 것이 가까워 인연의 깊이를 느끼기 쉬운 관계입니다.' },
      { ja: '価値観は近い部分と違う部分が半々。違いを面白がると楽しい関係になります。', ko: '가치관은 가까운 부분과 다른 부분이 반반. 차이를 재미있게 여기면 즐거운 관계가 됩니다.' },
      { ja: '育ってきた背景や価値観が違いやすい二人。違いを「間違い」にしないことが大切です。', ko: '자란 배경과 가치관이 다르기 쉬운 두 사람. 차이를 "틀림"으로 만들지 않는 것이 중요합니다.' },
    ],
    balance: [
      { ja: '足りない部分を互いに補い合える、バランスの良い組み合わせです。', ko: '부족한 부분을 서로 채워 줄 수 있는 균형 잡힌 조합입니다.' },
      { ja: '補い合う面と似た面がどちらもあります。得意を分け合うと力が出ます。', ko: '보완하는 면과 닮은 면이 모두 있습니다. 잘하는 것을 나누면 힘이 납니다.' },
      { ja: '似た性質に偏りやすく、同じところでつまずきがち。違うタイプの人の意見も取り入れてみて。', ko: '비슷한 성향에 치우치기 쉬워 같은 곳에서 걸리기 쉽습니다. 다른 타입의 의견도 받아들여 보세요.' },
    ],
    charm: [
      { ja: '惹かれ合う要素があり、ときめきや刺激を感じやすい二人です。', ko: '서로 끌리는 요소가 있어 설렘과 자극을 느끼기 쉬운 두 사람입니다.' },
      { ja: '穏やかに惹かれ合う関係。一緒に過ごす時間が魅力を育てます。', ko: '잔잔하게 끌리는 관계. 함께 보내는 시간이 매력을 키웁니다.' },
      { ja: '刺激よりも安心感が中心の関係。デートに変化を加えると新鮮です。', ko: '자극보다 안정감이 중심인 관계. 데이트에 변화를 주면 신선합니다.' },
    ],
  },
  work: {
    heart: [
      { ja: '考え方の波長が合い、意思疎通がスムーズな関係です。', ko: '생각의 파장이 맞아 의사소통이 매끄러운 관계입니다.' },
      { ja: '基本的に話が通じる関係。方針は言葉にして共有しておくと安心です。', ko: '기본적으로 말이 통하는 관계. 방침은 말로 공유해 두면 안심됩니다.' },
      { ja: '見方の違いが出やすい関係。目的を先にすり合わせると噛み合います。', ko: '보는 관점의 차이가 나기 쉬운 관계. 목적을 먼저 맞추면 잘 맞물립니다.' },
    ],
    life: [
      { ja: '仕事の進め方やペースが合いやすく、役割分担もスムーズです。', ko: '일하는 방식과 속도가 잘 맞아 역할 분담도 매끄럽습니다.' },
      { ja: 'ペースはおおむね合います。締め切りや連絡の頻度を確認しておくと安心です。', ko: '속도는 대체로 맞습니다. 마감과 연락 빈도를 확인해 두면 안심됩니다.' },
      { ja: '進め方のペースが違いやすい関係。連絡ルールと役割を先に決めましょう。', ko: '진행 속도가 다르기 쉬운 관계. 연락 규칙과 역할을 먼저 정하세요.' },
    ],
    value: [
      { ja: '目指す方向や大切にしたいことが近く、同じ景色を見やすい関係です。', ko: '지향하는 방향과 중시하는 것이 가까워 같은 곳을 보기 쉬운 관계입니다.' },
      { ja: '優先順位は近い部分と違う部分が半々。違いを活かすと視野が広がります。', ko: '우선순위는 가까운 부분과 다른 부분이 반반. 차이를 살리면 시야가 넓어집니다.' },
      { ja: '優先順位が違いやすい関係。大事にしたいことを先に共有しておきましょう。', ko: '우선순위가 다르기 쉬운 관계. 중시하는 것을 먼저 공유해 두세요.' },
    ],
    balance: [
      { ja: '得意・不得意を補い合えるチームです。役割を分けると力が出ます。', ko: '강점과 약점을 서로 채울 수 있는 팀입니다. 역할을 나누면 힘이 납니다.' },
      { ja: '補い合う面と似た面があります。得意な方が引き受ける分担がおすすめです。', ko: '보완하는 면과 닮은 면이 있습니다. 잘하는 쪽이 맡는 분담을 추천합니다.' },
      { ja: '似た強み・弱みに偏りやすい組み合わせ。外部の意見や第三者の視点を取り入れて。', ko: '비슷한 강점·약점에 치우치기 쉬운 조합. 외부 의견과 제3자의 시각을 받아들이세요.' },
    ],
    charm: [{ ja: '', ko: '' }, { ja: '', ko: '' }, { ja: '', ko: '' }],
  },
}

const ADVICE: Record<FactorKey, Pair> = {
  heart: { ja: '意見がぶつかったら、結論の前に、まず相手の気持ちを言葉で受け止めましょう。', ko: '의견이 부딪히면 결론 전에 먼저 상대의 마음을 말로 받아 주세요.' },
  life: { ja: '週に一度、予定や連絡のルールを軽く確認し合う時間をつくってみて。', ko: '일주일에 한 번, 일정과 연락 규칙을 가볍게 확인하는 시간을 가져 보세요.' },
  value: { ja: '違う意見が出たら、「どうしてそう思う?」と理由を聞くところから始めましょう。', ko: '다른 의견이 나오면 "왜 그렇게 생각해?"라고 이유를 묻는 데서 시작하세요.' },
  balance: { ja: '苦手なことを一人で抱えず、得意な方が引き受ける分担を決めておきましょう。', ko: '서툰 일을 혼자 끌어안지 말고, 잘하는 쪽이 맡도록 분담을 정해 두세요.' },
  charm: { ja: '新しい場所への外出や共通の趣味で、新鮮さを足してみて。', ko: '새로운 장소로 나가거나 공통 취미로 신선함을 더해 보세요.' },
}
const ADVICE_GOOD: Pair = { ja: 'どの項目もバランスよく整っています。感謝を言葉にする習慣が、この良さを保ちます。', ko: '모든 항목이 균형 있게 갖춰져 있습니다. 감사를 말로 표현하는 습관이 이 좋은 점을 지켜 줍니다.' }

export const tierOf = (stars: number) => (stars >= 4 ? 0 : stars === 3 ? 1 : 2)

export function factorText(kind: CompatKind, key: FactorKey, stars: number, lang: Lang): string {
  return TEXT[kind][key][tierOf(stars)][lang]
}

/** 最も低い項目に合わせた助言。全項目が★4以上なら共通の一文 */
export function adviceText(c: Compat, kind: CompatKind, lang: Lang): string {
  const keys: FactorKey[] = kind === 'love' ? ['heart', 'life', 'value', 'balance', 'charm'] : ['heart', 'life', 'value', 'balance']
  const low = keys.reduce((a, b) => (c.factors[b].stars < c.factors[a].stars ? b : a))
  return c.factors[low].stars >= 4 ? ADVICE_GOOD[lang] : ADVICE[low][lang]
}

/** 根拠の一行(あなた=A、お相手=B) */
export function basisText(c: Compat, key: FactorKey, lang: Lang, godName: (g: TenGod) => string, elementName: (e: Element) => string): string {
  const b = c.basis
  const ko = lang === 'ko'
  switch (key) {
    case 'heart': {
      const x = b.heart
      if (x.hap) return ko ? `두 사람의 일간은 ${x.a}와 ${x.b}로 천간합` : `二人の日干は${x.a}と${x.b}で天干合`
      if (x.same) return ko ? `두 사람의 일간은 ${x.a}와 ${x.b}로 같은 오행` : `二人の日干は${x.a}と${x.b}で同じ五行`
      return ko ? `일간 ${x.a}에서 본 ${x.b}는 ${godName(x.godAB)}` : `日干${x.a}から見て${x.b}は${godName(x.godAB)}`
    }
    case 'life':
    case 'value': {
      const x = b[key]
      const what = key === 'life' ? (ko ? '일지' : '日支') : ko ? '태어난 해의 지지' : '生まれ年の十二支'
      return x.relation === '平'
        ? ko ? `${what}는 ${x.a}와 ${x.b}(특별한 관계 없음)` : `${what}は${x.a}と${x.b}(特別な関係なし)`
        : ko ? `${what}는 ${x.a}와 ${x.b}로 「${x.relation}」` : `${what}は${x.a}と${x.b}で「${x.relation}」`
    }
    case 'balance': {
      const x = b.balance
      const parts: string[] = []
      if (x.aNeeds.count >= 2) parts.push(ko ? `당신에게 적은 ${elementName(x.aNeeds.element)}을 상대가 ${x.aNeeds.count}개 가짐` : `あなたに少ない${x.aNeeds.element}をお相手が${x.aNeeds.count}つ持つ`)
      if (x.bNeeds.count >= 2) parts.push(ko ? `상대에게 적은 ${elementName(x.bNeeds.element)}을 당신이 ${x.bNeeds.count}개 가짐` : `お相手に少ない${x.bNeeds.element}をあなたが${x.bNeeds.count}つ持つ`)
      if (x.crowded) parts.push(ko ? `둘 다 ${elementName(x.crowded)}가 3개 이상으로 치우침` : `二人とも${x.crowded}が3つ以上で偏りやすい`)
      return parts.length ? parts.join(ko ? ' · ' : '・') : ko ? '오행의 큰 보완 관계는 없음' : '五行の大きな補い合いは特になし'
    }
    case 'charm': {
      const x = b.charm
      if (x.aToB && x.bToA) return ko ? '서로의 일지·연지가 상대의 도화에 해당' : 'お互いの日支・年支が相手の桃花にあたる'
      if (x.aToB) return ko ? '당신의 지지가 상대의 도화에 해당' : 'あなたの支がお相手の桃花にあたる'
      if (x.bToA) return ko ? '상대의 지지가 당신의 도화에 해당' : 'お相手の支があなたの桃花にあたる'
      return ko ? '도화의 관계는 없음' : '桃花の関係は特になし'
    }
  }
}
