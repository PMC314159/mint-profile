# 박하 · m1nt2midnight

일러스트 입장 화면과 Instagram 스타일의 개인 성향글 사이트입니다.

- `dist/index.html`: 화면 구조
- `dist/style.css`: 반응형 스타일
- `dist/app.js`: Info / NG / Dream / List 문구 및 동작
- `dist/assets`: 제공된 일러스트의 웹용 사본

로컬 미리보기: `python -m http.server 5183 --directory dist`

GitHub Pages는 main 브랜치의 `/docs` 폴더를 게시합니다. 수정 후 `dist`의 내용을 `docs`에도 복사해 주세요.

일러스트의 권리는 각 원저작자에게 있습니다. 사이트용 제공 이미지이며 재사용 라이선스를 부여하지 않습니다.

## Naru용 성향글 메이커

`/maker/`에서 사이트 이름, 프로필, 입장 이미지, 카테고리, 본문과 사진 게시글을 편집할 수 있습니다. 기존 개인 성향글과 별도의 페이지이며, 기본 샘플에는 개인 일러스트를 포함하지 않습니다.

- 카테고리 추가·복제·삭제·순서 변경, 넘치는 하이라이트 좌우 스크롤
- 글 / 리스트 / 사진 게시글 형식, 사진마다 제목·설명·대체 설명 설정
- 이미지 업로드와 URL 입력, 카테고리별 프로필 설정
- IndexedDB 자동 저장, JSON 작업 저장·불러오기
- 이미지가 포함된 독립 HTML 다운로드
- [Naru handoff SDK 1.2.0](https://naru.pub/docs/launch)을 통한 나루에 띄우기

`dist/maker/story-profile-maker.zip`은 메이커를 다른 정적 호스트에서도 실행할 수 있는 파일 묶음입니다. `template.html`은 기본 샘플의 완성 페이지이며, 내려받은 HTML도 Naru의 첫 페이지로 쓸 때는 `index.html` 이름으로 업로드합니다. 메이커 ZIP의 `index.html`은 **편집기**이므로 완성 페이지와 구분해 사용하세요.

Naru의 확인 화면에서 로그인·적용해야 실제 사이트에 게시됩니다. Naru 계정에 대한 실제 적용은 자동으로 실행하지 않습니다.

## 레트로 성향글 메이커

`/retro/`에서 일러스트를 누르면 카테고리가 열리는 옛날 컴퓨터 창 스타일의 성향글을 만들 수 있습니다. 기존 개인 성향글, `/maker/`와 서로 영향을 주지 않습니다.

- `site.css`, `site.js`: 완성된 성향글의 화면과 동작 (미리보기와 결과물에 똑같이 들어감)
- `renderer.js`: 기본 샘플, 색 묶음, 데이터 검사, HTML 한 파일로 합치기
- `maker.*`: 편집기, 자동 저장(IndexedDB), 나루에 띄우기(handoff SDK 1.2.0, maker 이름 `retro-profile`)
- `fonts/`: [Galmuri](https://github.com/quiple/galmuri), SIL OFL 1.1

파일을 `fetch`로 읽으므로 로컬에서는 웹 서버로 열어야 합니다.
