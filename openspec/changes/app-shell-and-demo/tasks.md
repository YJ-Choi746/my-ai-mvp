# Tasks: app-shell-and-demo

> 각 항목 끝의 (Jira: …) 는 대응 이슈. 이 Change 는 대응 Jira 이슈가 없어 근거 문서를 적음.

## 1. 프로젝트 바탕

- [x] 1.1 `src/` 에 Vite + React + TypeScript 프로젝트를 만들고 `npm run build` 가 종료 코드 0 으로 끝나는지 확인 (Jira: 없음 · CLAUDE.md §3)
- [x] 1.2 `src/styles/tokens.css` 에 Hi-fi v2 토큰(색·글꼴·반경)을 넣고, 노랑 면 위 #0B0B0B·흰 카드 위 #696969 대비가 4.5:1 이상인지 계산해 README 에 기록 (Jira: 없음 · Figma 219:306)
- [x] 1.3 440px 중앙 카드 레이아웃을 만들고 375px·1280px 화면에서 가로 스크롤이 없는지 확인 (Jira: 없음 · CLAUDE.md §1)

## 2. Mock 데이터

- [x] 2.1 `src/mocks/` 에 시나리오 ①②③ 과 Mock 주소 목록(마포구·성동구·강남구 가정, 베타 지역 밖 주소 1개 포함)을 AI 명세 ① 입력 모양으로 만들고, 모든 수치에 출처가 있는지 단위 테스트로 확인 (Jira: SCRUM-44 Mock · Notion Day 10)
- [x] 2.2 단계별 지연(합계 약 3초)이 있는 Mock 진단 함수를 만들고, 시나리오별 결과가 맞게 나오는지 단위 테스트로 확인 (Jira: SCRUM-59 Mock)

## 3. 시연 컨트롤과 상태 규칙

- [x] 3.1 화면 아래 접히는 "시연용" 영역에 [예시 데이터 채우기] 를 넣고, 누르면 조건·주소가 시나리오 ① 값으로 채워지는지 확인 (Jira: 없음 · CLAUDE.md §3)
- [x] 3.2 [오류 Fallback 체험] 토글을 넣고, 켜면 다음 진단이 시나리오 ③ 으로 바뀌는지 확인 (Jira: SCRUM-44 Mock)
- [x] 3.3 Loading(단계 문구 3개)·Empty·Error(재시도+대체 수단)·Active(중복 클릭 방지) 공통 컴포넌트를 만들고, 버튼을 두 번 눌러도 한 번만 실행되는지 테스트로 확인 (Jira: 없음 · CLAUDE.md §3)
- [x] 3.4 진단 흐름 전체에서 앱 파일 외 네트워크 요청이 0건인지 브라우저 개발자 도구로 확인 (Jira: 없음 · CLAUDE.md §3)
