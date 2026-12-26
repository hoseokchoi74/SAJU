# 배포 체크리스트 (명세 12.4)

push = 배포(Vercel). 요청받았을 때만 push한다.

## 배포 전
| 항목 | 방법 |
|---|---|
| 롤백 방법 | Vercel 대시보드 → Deployments → 직전 정상 배포 → "Promote to Production"(즉시). 코드까지 되돌릴 때는 `git revert <커밋>` 후 push |
| 환경변수 | Vercel Production: `LINE_CHANNEL_ACCESS_TOKEN`(Sensitive), `CRON_SECRET`, `DEPLOY_HOOK_URL`. 값은 사용자가 대시보드에서 직접 입력(채팅·코드에 쓰지 않음). LINE은 새 계정 개설 전까지 미설정이 정상 |
| 테스트 | `npm test` 전부 통과(골든 테스트 포함: 사주 계산·절기·십이운성·궁합 등) |
| 빌드 | `npm run build` 성공, 페이지 수·사이트맵 URL 수가 의도와 같은지 |
| 기존 URL 회귀 | 사이트맵에 있던 URL이 사라지지 않았는지(빌드 로그의 페이지 수), 배포 후 `check-prod`로 전체 200 확인 |
| 모바일 검증 | 360px 폭에서 가로 넘침 0, 콘솔 오류 없음(새 화면을 추가했을 때) |
| SEO | title·description·canonical·JSON-LD, `noindex` 없음, 사이트맵 반영(`check-prod`가 title·canonical·noindex 확인) |
| 개인정보·광고 | `/privacy`·`/terms` 게시. GA4·AdSense·새 LINE 계정 도입 시 문구 갱신 |
| 운영 배포 승인 | 사용자의 "커밋하고 푸쉬해줘" |

## 배포 후 모니터링
1. `node scripts/check-prod.mjs` — 사이트맵 전 URL의 200·title·canonical·noindex, robots·llms·og 이미지, 404 처리. 실패 시 종료 코드 1
2. 새 기능은 운영 번들(`assets/index-*.js`)에 새 문자열이 들어갔는지 확인(해시가 바뀔 때까지 최대 3분 대기)
3. 매월 1일: Vercel Cron(`/api/redeploy` 00:05, `/api/indexnow` 01:05 UTC)이 돌았는지 Vercel Logs에서 확인
4. 매일 22:00 UTC: `/api/line-notify`(LINE 새 계정·토큰 설정 후에만 발송)
5. Search Console: 색인 상태·오류, Bing Webmaster는 필요 시

## 정기 점검(연 1회)
- 다음 연도 데이터(절기·길일·운세 텍스트) 추가 여부 — 현재 2027까지
- 달력 데이터 대조: `docs/CALC_VERIFICATION.md`, `docs/EXTERNAL_CHECK_CASES.md`
- 만세력 라이브러리는 1.0.8 고정. 올릴 때는 골든 테스트 통과 확인 후
