# Design: app-shell-and-demo

## Context

- `src/` 는 비어 있다. 백엔드·DB·외부 API 키 없이 동작해야 하고, `npm run build` 가 통과해 Vercel 에 자동 배포돼야 한다 (CLAUDE.md §3).
- 화면 기준은 Figma Hi-fi v2 (390×844 프레임, 노랑 상단 + 흰 카드).
- 동기는 proposal.md 의 Why 참고.

## Goals / Non-Goals

**Goals:**
- 이후 Change 가 화면만 추가하면 되도록 토큰·Mock·상태 규칙을 한 곳에 둔다.
- 시연자가 버튼 하나로 정상·데이터 부족·실패 흐름을 재현할 수 있게 한다.

**Non-Goals:**
- 실제 데이터 연동 구조(API 클라이언트, 캐시) 설계
- 서버 렌더링, 라우팅 라이브러리 도입

## Decisions

1. **Vite + React + TypeScript (정적 빌드)**
   - 이유: 서버가 필요 없고 `npm run build` 결과(`dist/`)를 Vercel 이 그대로 배포한다. 화면 수가 적어 Next.js 의 서버 기능이 필요 없다.
   - 대안: Next.js(서버 기능 불필요·설정 증가), 순수 HTML(상태 5종 관리가 번거로움).
2. **화면 전환은 앱 상태 값으로 처리 (라우터 없음)**
   - 이유: M1 흐름이 스플래시 → 조건 입력 → 주소 → 로딩 → 리포트 한 줄이라 URL 이 필요 없다. 새로고침 시 스플래시로 돌아가도 된다.
   - 대안: React Router (Change 7 의 홈·탭 도입 때 다시 검토).
3. **디자인 토큰은 CSS 변수 한 파일 (`src/styles/tokens.css`)**
   - 이름은 Figma 변수 이름을 따른다 (`--brand-yellow`, `--bg-inverse`, `--signal-safe` …). 외부 UI 라이브러리를 쓰지 않는다.
4. **Mock 데이터는 TypeScript 모듈 (`src/mocks/`)**
   - 시나리오마다 AI 명세 ①의 입력 모양(`risk_items[]`, `price_range`, `comps[]`, `unknowns[]`)을 그대로 따른다. 나중에 실제 API 로 바꿀 때 화면 코드를 건드리지 않게 하기 위해서다.
   - 진단 함수는 `setTimeout` 으로 단계별 지연(합계 약 3초)을 흉내 낸다.
5. **글꼴은 시스템에 없으면 대체 글꼴**
   - Noto Sans KR 을 우선 지정하고 없으면 `Apple SD Gothic Neo`, `sans-serif` 로 대체한다. 외부 글꼴 CDN 은 쓰지 않는다 (외부 요청 0건 원칙).

## Risks / Trade-offs

- [Noto Sans KR 이 없는 기기에서 모양이 조금 다름] → 대체 글꼴 순서를 정하고, 행간·크기는 토큰으로 고정한다.
- [Mock 이 실제 데이터보다 깔끔해 시연이 과하게 좋아 보임] → 시나리오 ②③으로 실패·부족 화면을 함께 보여 준다.
- [상태 값 전환은 브라우저 뒤로 가기를 지원하지 않음] → 각 화면에 이전 단계 버튼을 둔다. 탭 도입 시 라우터로 바꾼다.

## Open Questions

- 베타 3개 구의 실제 이름은 Notion·Jira 에 없다. Mock 에서는 마포구·성동구·강남구를 가정해 쓰고, 정해지면 Mock 값만 바꾼다.
