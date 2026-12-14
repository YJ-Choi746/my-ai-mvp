# Proposal: app-shell-and-demo

## Why

빌디 MVP v1은 백엔드·DB·외부 API 없이 브라우저에서 바로 동작하고, 발표 때 누구나 입력 없이 진단 흐름과 실패 상황을 체험할 수 있어야 한다 (CLAUDE.md §1·§3). M1 스프린트의 화면 Change(주소 입력, 진단 리포트, 데이터 부족)가 같은 레이아웃·디자인 토큰·Mock 데이터·상태 UI를 쓰도록 공통 바탕을 먼저 만든다.

## What Changes

### Must
1. 모바일 퍼스트 440px 중앙 정렬 카드형 앱 틀 (데스크톱에서도 가운데 한 장으로 표시)
2. Figma Hi-fi v2 디자인 토큰 (노랑 #F6D552 면, 검정 #0B0B0B CTA, Noto Sans KR, 신호등 색)
3. 한국어 Mock 진단 시나리오 3종: ① 데이터 충분 ② 데이터 부족 ③ AI 설명 실패
4. 발표 시연용 [예시 데이터 채우기] 버튼과 [오류 Fallback 체험] 토글
5. 화면 5대 상태(Normal · Loading · Empty · Error · Active)를 같은 방식으로 보여 주는 공통 규칙

### Won't
- 로그인·회원가입, 결제, 관리자(매니저) 화면 (PRD Won't, CLAUDE.md)
- 실제 공공 API·지도 API·AI API 호출 (Mock 으로 대신함)
- 하단 탭바와 홈·전문가 찾기·설정 화면 (Change 7 이후)

## Capabilities

### New Capabilities
- `app-shell`: 앱 틀, 디자인 토큰, Mock 시나리오, 시연 컨트롤, 화면 5대 상태 공통 규칙

### Modified Capabilities
- (없음)

## 출처

| 구분 | 근거 |
|---|---|
| Jira | 직접 대응 이슈 없음. M1 화면 Subtask(SCRUM-60·61·62)의 바탕. Fallback 은 SCRUM-44(NFR-09, M3)를 Mock 으로 앞당김 |
| Notion | Day 10 AI 기능 명세 ⑤ Fallback, Day 09 NFR-09 |
| Figma | Design Guideline 04-1 Hi-fi 컬러 v2 · 02 Typography (219:306) |
| 프로젝트 규칙 | CLAUDE.md §2 UI, §3 Mock·배포 제약 |

## Impact

- 새 프론트엔드 프로젝트 `src/` 생성 (빌드 도구와 구조는 design.md)
- 이후 Change(address-input, diagnosis-report, data-shortage)가 이 Change 의 토큰·Mock·상태 규칙에 의존
