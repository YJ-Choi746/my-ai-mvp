# Proposal: result-notification

## Why

빌디 MVP 의 Must ④ 는 **결과 알림톡 (정보성, 연락처 수신 동의)** 이다. 자산가는 진단을 받고 바로 결정하지 않고 상담 전에 다시 꺼내 본다. 결과를 놓치지 않게 카카오 알림톡으로 진단 결과와 리포트 링크를 보내 주어야 한다 ([SCRUM-21 US-07](https://yeonj445.atlassian.net/browse/SCRUM-21)). 지금 MVP 는 질문 접수 화면에서 "알림톡으로 알려 드려요" 안내만 있고, 진단 결과를 받는 흐름이 없다. 이 Change 는 실제 발송 없이(백엔드·카카오 API 없음) 수신 동의 → 발송 → 메시지 미리보기 → 실패 시 사이트 알림함 저장까지를 Mock 으로 시연할 수 있게 한다.

## What Changes

### Must
1. 리포트에 **[결과 알림톡 받기]** 진입 (정상·데이터 부족·Fallback 리포트 모두)
2. **연락처 + 필수 수신 동의**: 휴대폰 번호 검증, 정보성 알림 동의(받는 내용·목적·보유 기간 보기), 동의 전 [알림톡 보내기] 비활성 (US-07, P-08)
3. **광고성 알림은 별도 선택**: "시세 변동 알림(광고성)" 은 기본 꺼짐, 켜지 않아도 진행 가능 (NFR-07, SCRUM-40)
4. **발송 완료(Mock)**: 가린 번호 + 보낸 시각 + 카카오 알림톡 모양 메시지 미리보기. 메시지는 정보성 템플릿만(광고 문구 없음), 진단 요약 + [리포트 다시 보기] 링크 (US-07, SCRUM-70)
5. **발송 실패 → 사이트 알림함 저장**: 실패 안내 + 알림함에 같은 내용 저장 + [다시 보내기] (SCRUM-71)
6. 개인정보: 번호는 화면 상태에만 두고 저장소·네트워크로 보내지 않음 (NFR-08)

### Won't
- 실제 카카오 알림톡 발송·템플릿 심사 (SCRUM-70, 백엔드 단계)
- 실제 시세 변동 알림 발송 (광고성, Should)
- 로그인 알림함 (로그인 없음 — 비가입자는 리포트 링크로 재접근, 이 MVP 에서는 같은 세션 안의 알림함만)
- 상담 신청 (SCRUM-50) → 별도 Change `consult-request`

## Capabilities

### New Capabilities
- `result-notification`: 진단 결과 알림톡 수신 동의·Mock 발송·메시지 미리보기·실패 시 알림함 저장

### Modified Capabilities
- (없음. diagnosis-report 는 아직 보관되지 않은 새 기능이라 진입 버튼 추가는 이 Change 의 요구사항과 tasks 로 다룸)

## 원본 자료

| 구분 | 자료 | 링크 |
|---|---|---|
| Jira 스토리 | SCRUM-21 US-07 진단 결과와 질문 답변을 카카오톡으로 받고 싶다 (Must, M2) | https://yeonj445.atlassian.net/browse/SCRUM-21 |
| Jira 하위 작업 | SCRUM-40 NFR-07 알림톡은 정보성 템플릿만, 시세 알림은 광고성 수신 동의자에게만 | https://yeonj445.atlassian.net/browse/SCRUM-40 |
| Jira 하위 작업 | SCRUM-70 심사 통과한 템플릿 등록 + 테스트 발송 → Mock | https://yeonj445.atlassian.net/browse/SCRUM-70 |
| Jira 하위 작업 | SCRUM-71 발송 연동 + 실패·수신 거부 시 사이트 알림함 저장, 비가입자는 리포트 링크로 재접근 | https://yeonj445.atlassian.net/browse/SCRUM-71 |
| Notion 정책 | P-08 수신 동의 | https://app.notion.com/p/42b0246cdb0881b3a582df70092a4c34 |
| RTM | `docs/traceability.md` §2 Change 6 | [../../../docs/traceability.md](../../../docs/traceability.md) |

## Impact

- 새 화면: 알림톡 신청(연락처·동의), 발송 완료(메시지 미리보기), 사이트 알림함
- 바뀌는 화면: 리포트(진입 카드 추가)
- 새 Mock: `sendResultNotification` (지연 800ms, [오류 Fallback 체험] 이 켜져 있으면 실패)
