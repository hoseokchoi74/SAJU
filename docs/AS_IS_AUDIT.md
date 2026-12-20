# 현행 시스템 조사 (Phase 0)

조사일: 2026-12-20 / 기준 커밋: `c5a269d` / 요구사항: `koyomisaju_claude_development_spec.md`

## 1. 기술 스택과 구성

- React 19 + TypeScript 6 + Vite 8, npm, Node 24. 런타임 의존성은 `@fullstackfamily/manseryeok`(잠금 1.0.8), `qrcode-generator`.
- 서버·DB·회원 기능 없음. 계산은 모두 브라우저와 빌드 시점에서 규칙 기반으로 수행(AI 호출 없음).
- 배포: GitHub `main` push → Vercel 자동 배포. `cleanUrls`.
- Vercel Cron: 매월 1일 `api/redeploy.js`(재배포), `api/indexnow.js`(URL 알림). 환경변수 `DEPLOY_HOOK_URL`, `CRON_SECRET`.

```
브라우저 ── 정적 HTML(214p, 사전 렌더링) + React
              └ koyomi.ts ── manseryeok(음력·일진·시주) + sekki.ts(절입)
빌드: vite build → SSR 빌드 → scripts/prerender.mjs (HTML, sitemap, llms.txt, /unsei 등 최신 별칭)
```

## 2. URL과 페이지 기능

| URL | 기능 | 캡처 |
|---|---|---|
| `/` | 사주 입력·결과, 오늘의 달력, 월간 랭킹, 개운 달력, 소개, FAQ, LINE | [home](captures/home.png) |
| `/about` | 계산 방법·출처 | [about](captures/about.png) |
| `/kichijitsu/{2026,2027}` | 연간 길일 | [kichijitsu](captures/kichijitsu.png) |
| `/rokuyo/{2026,2027}` | 연간 六曜 | [rokuyo](captures/rokuyo.png) |
| `/unsei/{2026-10 ~ 2027-12}` | 월간 12간지 랭킹 | [unsei-month](captures/unsei-month.png) |
| `/eto/{동물}/{YYYY-MM}` | 띠×월 | [eto-month](captures/eto-month.png) |
| `/unsei/2027` | 연간 랭킹 | [unsei-year](captures/unsei-year.png) |
| `/eto/{동물}/2027` | 띠×연 | [eto-year](captures/eto-year.png) |
| `/unsei`, `/kichijitsu`, `/rokuyo` | 최신 페이지로 보내는 별칭(noindex, LINE 리치 메뉴용) | |

개인 결과 화면은 별도 URL 없이 홈의 폼 아래에 표시됩니다(캡처 없음).

## 3. 계산 모듈과 데이터 출처

| 항목 | 위치 | 내용 |
|---|---|---|
| 명식 | `src/lib/koyomi.ts` `getPillars` | 일주·시주는 manseryeok, 연주·월주는 절입 시각으로 계산 |
| 절입 | `src/lib/sekki.ts`, `setsu-naoj.ts` | 2004~2027년 국립천문대 공표값, 그 외 계산식(±12분) |
| 진태양시 | `getPillars` | (경도−135)×4분. 도도부현청 소재지 경도 |
| 六曜·선일 | `getDayInfo` | KASI 음력, 선일은 절월 기준 |
| 월운·연운 | `getZodiacMonthly`, `getZodiacYearly` | 지지 관계 + 천간 오행 점수 |
| 개인 월운 | `getPersonalMonthly` | 십신, 신강·신약, 분야별 날짜 점수 |
| 문장 | `src/data/content.ts`, `bank.ts`, `year2027.ts` | 고정 템플릿 |

## 4. 분석·광고·LINE·SEO·개인정보

- **GA4, AdSense:** 코드 없음. 
- **Search Console:** 사이트맵 제출 성공, 색인 요청 완료(2026-12-20). Bing 인증 파일 있음.
- **LINE:** 친구 추가 링크·QR·리치 메뉴 디자인만 있음. Messaging API 연동 코드 없음. 화면에는 "개운일 알림을 보내 드린다"고 안내하므로 **실제 발송 운영 여부 확인 필요**.
- **SEO:** 페이지별 title·description·canonical, FAQPage·BreadcrumbList·WebPage, sitemap, robots, llms.txt. `og:image` 없음.
- **개인정보:** 생년월일은 저장·전송하지 않음(`src`에 네트워크 호출 없음). localStorage는 검토용 언어 설정만. 외부 로딩은 Google Fonts, LINE 버튼 이미지.
- **정책 문서:** 개인정보 처리방침·이용약관 없음. 푸터에 오락용 안내만 있음.

## 5. 반드시 지켜야 할 것

- `getPillars`, `sekki.ts`, `getDayInfo`의 계산 결과 (`npm test`)
- 2절의 모든 URL. `FIRST_MONTH`를 옮기지 않음
- 생년월일을 저장·전송하지 않는 구조
- 검토용 한국어 표시(`?review`), IndexNow 키 파일, Bing 인증 파일

## 6. 알려진 문제와 한계

| # | 내용 | 영향 | 처리 시점 |
|---|---|---|---|
| 1 | 오늘의 달력·길일 상세의 **월 간지**는 manseryeok 값이라 절입 기준과 다름: 2026년 1/5, 3/5, 5/5, 8/7, 9/7, 11/7, 2027년 1/5 | 표시 오류(길일 판정·사주는 정상) | 별도 승인 후 수정 |
| 2 | 결과 화면에 "연간 운세는 곧 공개"라는 옛 문구 | 사실과 다름 | Phase 1 |
| 3 | "오늘"이 일본 시간이 아니라 사용자 기기 시간 | 해외 접속 시 날짜 차이 | Phase 1 (정책 결정) |
| 4 | 해외 출생은 경도 135°(일본 시간) 가정, 시간대 입력 없음 | 해외 출생자 부정확 | Phase 2 검토 |
| 5 | 출생시간은 정시 단위(분 입력 없음) | 시주·절입 경계에서 오차 가능 | Phase 2 검토 |
| 6 | 생년 선택이 1930~2025년 | 2026년생 입력 불가 | Phase 1 |
| 7 | `package.json`의 manseryeok 버전이 `latest` | 재설치 시 계산이 바뀔 위험 | 1.0.8 고정 권장 |
| 8 | 메뉴에 현재 위치 표시·`aria-expanded` 없음 | 접근성 | Phase 1 |

## 7. 계산 테스트

`npm test` — 절입 전후, 자정 전후, 시간 미입력, 진태양시(날짜가 넘어가는 경우 포함), 윤일, 135° 입력, 2026·2027 달력 전체, 월운·연운.
값은 **현재 결과를 기록한 것**이며 정확성 검증은 README의 대조 기록에 따릅니다. 윤달은 입력 구조에 없고(양력만), 시간대가 있는 해외 출생 케이스는 기능이 없어 테스트도 없습니다.

## 8. 요구사항 대비 현황

| 상태 | 항목 |
|---|---|
| 이미 구현 | 무료·무가입 사주, 진태양시·절입, 六曜·길일 달력, 월간 12간지(이전·다음 달, 고유 URL), 2027 연간(12간지), sitemap·canonical·구조화 데이터, LINE 친구 추가 |
| 일부 구현 | 메인 화면 구성, 메뉴(7개 중 일부), 결과 화면(명식·오행·분야별 해석은 있고 용어 설명은 부족), 월간 랭킹의 분야별 순위, 접근성 |
| 미구현 | 개인 오늘의 운세, 십이운성, 대운·세운, 궁합, GA4, AdSense, 제휴, 처리방침·약관, LINE 알림 연동, 유료 리포트 |
| 확인 필요 | LINE 발송 운영 여부, 2027 해설 문장 검수, 성능(Lighthouse 미측정), 개인 오늘의 운세 계산 규칙 승인 |

## 9. Phase별 영향도

| Phase | 주요 파일 | 위험 |
|---|---|---|
| 1 | `HomePage`, `Layout`, `TodayCard`, `styles.css` | 낮음(계산 변경 없음) |
| 2 | `Result`, `BirthForm`, `bank.ts` | 중간(입력 의미를 바꾸면 안 됨) |
| 3 | `koyomi.ts`, `routes.ts`, 새 페이지 | 높음(새 계산 규칙 승인 필요) |
| 4 | `seo.ts`, `prerender.mjs`, `index.html` | 낮음 |
| 5 | `api/`, 외부 LINE 설정 | 높음(비용·동의) |
| 6 | 설정, 정책 페이지 | 중간(심사·법적 표시) |
