# Tasks: result-notification

> 각 항목 끝의 (Jira: …) 는 대응 이슈 (https://yeonj445.atlassian.net/browse/<ID>). 선행 Change: diagnosis-report, unknowns-and-question
> Notion: Day 09 PRD US-07, Day 10 정책 P-08

## 1. 진입과 동의

- [x] 1.1 리포트 맨 아래 [결과 저장하기] → 카카오톡으로 받기 · 내 계정에 저장 선택 창을 만들고 세 종류 리포트 모두에서 되는지 테스트로 확인 (Jira: SCRUM-21)
- [x] 1.2 알림톡 신청 화면(번호 검증, 필수 정보성 동의 + 내용 보기, 선택 광고성 동의 기본 꺼짐)을 만들고 동의 전 비활성·잘못된 번호 오류를 테스트로 확인 (Jira: SCRUM-21, SCRUM-40)

## 2. 발송

- [x] 2.1 `sendResultNotification` Mock(800ms, 실패 토글)과 정보성 메시지 템플릿을 만들고 광고 문구가 없는지 단위 테스트로 확인 (Jira: SCRUM-70, SCRUM-40)
- [x] 2.2 발송 완료 화면(가린 번호, 보낸 시각, 메시지 미리보기, [리포트 다시 보기])을 만들고 전체 번호가 화면에 없는지 테스트로 확인 (Jira: SCRUM-21)
- [x] 2.3 실패 시 사이트 알림함 저장 + [다시 보내기] 를 만들고 [오류 Fallback 체험] 으로 재현해 확인 (Jira: SCRUM-71)

## 3. 점검

- [x] 3.1 375px 에서 가로 스크롤 없이 흐름 전체가 되는지, 번호가 저장소·네트워크에 없는지 브라우저로 확인 (Jira: SCRUM-42)
