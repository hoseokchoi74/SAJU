# OG 이미지·움직이는 GIF 생성 도구

`public/og.jpg`(링크 미리보기용 정지 이미지)와 `public/og-anim.gif`(筆で福・運・健・財を書くアニメ)를 만드는 스크립트. 사이트 빌드에는 쓰이지 않는다.

- `scene.tpl.html`: 캔버스 장면. `__STROKES__`를 `strokes.json`으로 치환해 `scene2.html`로 저장한 뒤 렌더한다. 글자를 바꾸려면 `KANJI` 배열과 `strokes.json`을 함께 고친다.
- `render.mjs`: Edge(헤드리스, CDP)로 프레임을 캡처해 GIF로 인코딩. 필요한 패키지(`gifenc`, `pngjs`)는 프로젝트에 넣지 않고 별도 폴더에 설치해서 쓴다. 경로는 스크립트 상단 인자를 환경에 맞게 수정.
- 붓 표현은 筆順(획 중심선)을 따라 굵기를 바꿔가며(入り・本体・払い) 점을 찍는 방식이다.

## 출처 표기
`strokes.json`의 획 데이터는 **KanjiVG**(http://kanjivg.tagaini.net, © Ulrich Apel 외, **CC BY-SA 3.0**)에서 가져왔다. 이 데이터를 사용·가공한 결과물을 배포할 때는 출처 표기가 필요하고, 가공한 데이터는 같은 조건(CC BY-SA)으로 공개해야 한다.
