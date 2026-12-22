# 지혁의 AI 공부 링크 모음

인스타 인플루언서들이 공유한 AI 공부 링크를 카테고리 탭으로 정리한 정적 사이트.

- 사이트: https://aistudylink.pages.dev
- GitHub: `boom2211/aistudylink` (main, 2026-12-22에 `product-builder-lecture`에서 이름 변경). **push하면 Cloudflare Pages가 자동 배포.**
- 배포 후 확인: `gh api repos/boom2211/aistudylink/commits/<sha>/check-runs` 가 success인지, 사이트에 반영됐는지.

## 사용자 선호

- 답변과 진행 안내는 전부 **한국어**로.
- 링크만 받으면 내용 확인 → 분류 → 추가 → push → 배포 확인까지 한 번에.
- 사용자는 아이폰(13 Pro / 16)으로 확인함. Playwright는 화면 안 보이는 모드(headless).
- "배포금지" 표시된 자료는 공개 사이트에 올리기 전에 물어볼 것.

## 링크 추가 방법

`links.json` 한 파일에 추가한다. 필드:

```json
{
  "category": "영상 편집·생성",
  "title": "제목",
  "description": "무엇이 담겼는지 한 줄 (한국어)",
  "source": "공유한 인플루언서 이름",
  "url": "https://...",
  "added": "YYYY-MM-DD"
}
```

- 사용자가 날짜를 말하지 않으면 오늘 날짜. 최근 추가 순으로 자동 정렬된다.
- URL 끝의 추적 코드(fbclid, utm_*, igsh, lqvp 등)는 지운다.
- 내용은 페이지를 직접 열어 확인하고 쓴다. 노션·인스타처럼 로그인이나 봇 확인이 있는 곳은 Aside CLI(`~/.local/bin/aside repl`)로 읽는다. 못 읽었으면 그렇다고 밝힌다.
- 새 카테고리는 `main.js`의 `CATEGORY_STYLE`에 아이콘·색을 추가 (색은 `style.css`의 `--색이름`과 `.c-색이름`).

## 디자인과 구조

- 다크 전용 (라이트 모드·토글은 사용자가 삭제 요청).
- 히어로: `blackhole.js` — 직접 작성한 WebGL 레이마칭 셰이더(중력 렌즈, 도플러, 빛줄기 질감).
  스크롤하면 그림자 속으로 들어가 화면이 검게 채워지고, `.hero-next` 제목이 줌인되며 나타남.
  WebGL이 없으면 `orbit.js`(2D)로 대체. 레퍼런스: eventide.framer.ai (코드는 복사하지 않고 원리만 참고).
- 글꼴: Geist / Geist Mono + Pretendard. 한글 큰 제목 줄 높이는 1.3.
- 카드 제목·설명은 마지막 두 단어를 붙여 한 단어만 다음 줄로 떨어지지 않게 함(`noWidow`).

## 검사 (배포 전)

`tools/`에 Playwright 스크립트가 있다. 처음 한 번 `cd tools && npm install && npx playwright install webkit`.
사이트 폴더에서 `python3 -m http.server 8765`로 띄운 뒤:

- `node tools/qa.js http://localhost:8765/ <저장폴더>` — 탭 클릭, 가로 넘침, 콘솔 오류 (PC·모바일)
- `node tools/wrap.js http://localhost:8765/ <저장폴더>` — **아이폰 Safari 엔진(WebKit)** 으로 모든 문장의 줄바꿈 검사
- `node tools/dive.js http://localhost:8765/ <저장폴더>` — 블랙홀 진입 → 제목 줌인 단계별 화면
- `node tools/perf.js http://localhost:8765/` — 스크롤 중 프레임 속도 (목표 60fps)
- `node tools/canvas-ratio.js http://localhost:8765/` — Safari에서 블랙홀 캔버스 비율이 맞는지

Chrome 에뮬레이션은 Safari 버그를 못 잡는다. 모바일은 반드시 WebKit으로 확인.
