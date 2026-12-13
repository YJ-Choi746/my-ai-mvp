# Proposal: unknowns-and-question

## Why

빌디는 "AI가 있다"가 아니라 **출처 표시 + '이 진단이 모르는 것' 표시 + 자격 있는 전문가 연결**로 차별화한다 ([PRD ① 근거 3](https://app.notion.com/p/Day-09-PRD-4300246cdb0880d6abd6e01ff43fa02a)). M1 리포트는 진단이 확인한 것만 보여 주므로, 사용자가 진단을 맹신하거나 모르는 부분을 그냥 넘길 위험이 있다. 이 Change 는 Jira 스프린트 **빌디 M2 (2주)** 의 목표인 "'이 진단이 모르는 것' + 무료 전문가 질문(US-06) + 심층 질문 대기 신청(US-10)"을 프론트엔드 Mock 으로 만든다. M2 종료 게이트 B(UT 5명 중 3명 이상이 질문까지 완료 + 대기 신청 클릭 기록 정상)를 시연할 수 있어야 한다.

## What Changes

### Must
1. 리포트 하단 **'이 진단이 모르는 것'** 섹션: 미확인 항목 최소 3개 + 항목마다 [전문가에게 질문] (US-04)
2. **무료 질문 접수**: 질문 유형 3종(데이터 · 가격·거래 · 세금·법률) 선택 → 질문 500자 이내 → 연락처·수신 동의 → 접수 완료 화면 (US-06 ①)
3. **유형별 처리 안내**: 데이터 → 빌디 매니저, 가격·거래 → 공인중개사 자격 매니저가 24시간 안에 무료 답변. 세금·법률 → 빌디가 답하지 않고 파트너 연결 안내만 (US-06 ②③)
4. **답변 보기(Mock)**: 시연용 [답변 도착 체험]으로 Mock 답변 표시. 가격 답변은 범위·비교 거래로만
5. **[심층 질문 5,000원] 대기 신청**: 답변 아래 버튼, 결제 없음, "오픈 시 안내" 표시, 클릭 이벤트 기록 (US-10, 가짜 문 테스트)
6. 데이터 부족 화면과 리포트의 M1 "곧 열려요" 버튼을 실제 질문 흐름으로 연결

### Won't
- 실제 알림톡 발송 (SCRUM-21·70·71, 카카오 템플릿 심사 필요 → Change 6). 이 Change 는 "알림톡으로 알려 드려요" 안내 문구만 보여 줌
- 실제 매니저 배정·답변 작성 화면 (SCRUM-66·67, 백엔드·매니저 도구) → Mock 답변으로 대체
- 결제 (PRD Won't ③, 공인중개사법 제33조 제1항 3호 위험)
- 매니저 처리 용량 초과 대기열 (SCRUM-69, M3)
- 질문 유형 자동 분류 (SCRUM-36 NFR-05, Should)
- 상담 신청 (SCRUM-50) → Change 6 `consult-request-and-consent`

## Capabilities

### New Capabilities
- `unknowns-and-question`: '이 진단이 모르는 것' 표시, 무료 전문가 질문 접수·유형별 안내·Mock 답변, 심층 질문 대기 신청

### Modified Capabilities
- (없음. diagnosis-report · data-shortage 는 아직 보관되지 않은 새 기능이라 그 버튼 동작의 변경은 이 Change 의 요구사항과 tasks 로 다룸)

## 원본 자료

| 구분 | 자료 | 링크 |
|---|---|---|
| Jira 스토리 | SCRUM-8 US-04 이 진단이 모르는 것 (M2) | https://yeonj445.atlassian.net/browse/SCRUM-8 |
| Jira 스토리 | SCRUM-20 US-06 무료 질문 하나 (스프린트 미배정, M2 목표에 포함) | https://yeonj445.atlassian.net/browse/SCRUM-20 |
| Jira 스토리 | SCRUM-24 US-10 유료 심층 질문 (M2) | https://yeonj445.atlassian.net/browse/SCRUM-24 |
| Jira 하위 작업 | SCRUM-63 미확인 항목 최소 3개 + 항목별 질문 버튼 (M2) | https://yeonj445.atlassian.net/browse/SCRUM-63 |
| Jira 하위 작업 | SCRUM-65 질문 접수 폼 (유형 3종·500자·연락처·수신 동의) | https://yeonj445.atlassian.net/browse/SCRUM-65 |
| Jira 하위 작업 | SCRUM-66 유형별 자동 배정 → Mock 안내 | https://yeonj445.atlassian.net/browse/SCRUM-66 |
| Jira 하위 작업 | SCRUM-67 매니저 답변 (가격은 범위·비교 거래만) → Mock 답변 | https://yeonj445.atlassian.net/browse/SCRUM-67 |
| Jira 하위 작업 | SCRUM-68 세금·법률 → 파트너 연결 안내만 | https://yeonj445.atlassian.net/browse/SCRUM-68 |
| Jira 하위 작업 | SCRUM-74 [심층 질문 5,000원] 대기 신청 버튼 (M2) | https://yeonj445.atlassian.net/browse/SCRUM-74 |
| Jira NFR | SCRUM-38 NFR-06 고지·가격 답변 자격, SCRUM-30 NFR-02 24시간 답변, SCRUM-42 NFR-08 개인정보 | https://yeonj445.atlassian.net/browse/SCRUM-38 |
| Jira 운영 | SCRUM-54 퍼널 이벤트 (질문·대기 신청 클릭), SCRUM-55 게이트 B UT | https://yeonj445.atlassian.net/browse/SCRUM-54 |
| Notion 정책 | PRD ③ 정상 2·④ Must ②·Won't ③·⑥ 리스크(자격 범위), US-04·06·10, NFR-02·03·06·08 | https://app.notion.com/p/Day-09-PRD-4300246cdb0880d6abd6e01ff43fa02a |
| Notion 정책 | Day 10 서비스 정책 P-05 무료 질문 한도, P-08 수신 동의 (메인 페이지 하위) | https://app.notion.com/p/42b0246cdb0881b3a582df70092a4c34 |
| Notion IA·시나리오 | 질문 흐름, 실패 문구 | https://app.notion.com/p/Day-07-42b0246cdb08809e990de116898c4b7c |
| Notion UT | 개선 #2 "매니저 확인은 원할 때만" 문구 | https://app.notion.com/p/Day-08-42e0246cdb0880909126c6216c262238 |
| Figma 와이어프레임 | 09 진단 리포트 ('이 진단이 모르는 것' 블록) 4:267 | https://www.figma.com/design/tRnZs72OOFVkfKsIo18XLn/?node-id=4-267 |
| Figma 와이어프레임 | 10 데이터 부족 4:274, 11 매니저 확인 요청 4:281 | https://www.figma.com/design/tRnZs72OOFVkfKsIo18XLn/?node-id=4-281 |
| Figma 스토리보드 | 스토리보드 (5대 상태), D0-3 무료 진단서 3 153:1080 | https://www.figma.com/design/tRnZs72OOFVkfKsIo18XLn/?node-id=36-1321 |
| Figma 디자인 | Hi-fi 리포트 249:1187 (질문 화면 Hi-fi 없음), Design Guideline 219:306 | https://www.figma.com/design/tRnZs72OOFVkfKsIo18XLn/?node-id=249-1187 |
| RTM | `docs/traceability.md` §2 Change 5 | [../../../docs/traceability.md](../../../docs/traceability.md) |

## Impact

- 새 화면: 질문 유형 선택, 질문 작성, 연락처·동의, 접수 완료, 세금·법률 파트너 안내, Mock 답변
- 바뀌는 화면: 리포트(하단 섹션 추가, [전문가 상담] 옆 질문 진입), 데이터 부족([매니저에게 무료로 물어보기]가 질문 흐름으로 연결)
- **개인정보**: 연락처를 처음으로 받는 화면이다. MVP 는 백엔드가 없으므로 연락처를 어디에도 보내거나 저장하지 않는다 (NFR-08)
- 의존: app-shell-and-demo (Mock·시연 컨트롤), diagnosis-report, data-shortage
- Figma 반영 필요: 질문 흐름 Hi-fi 화면이 없고, 와이어프레임의 미확인 항목 예시(등기 변동·집 상태·계약 특약)가 Notion 예시(임차인 계약 조건·내부 하자·개발 계획)와 다름
