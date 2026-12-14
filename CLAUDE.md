# CLAUDE.md — 프로젝트 개발 규칙

작업을 시작하기 전에 `docs/sources.md`(기획 자료 원본 목록과 활용 원칙)를 먼저 읽는다.

## 1. 프로젝트 목표
- 서비스명: 빌디
- 목표: 승인된 OpenSpec 명세를 기준으로 프론트엔드 웹 MVP v1 구현 및 Vercel CI/CD 배포
- 타깃 디바이스: 모바일 퍼스트 (최대 너비 440px 중앙 정렬 카드형 UI) + 데스크톱 대응

## 2. UI & 컬러 시스템 (Figma Hi-fi v2 · WCAG AA)
- 기준: Figma "Design Guideline" 페이지의 04-1 Hi-fi 컬러 v2 (노드 219:306). 화면 구성은 노랑 상단 + 흰 바텀시트·카드
- 폰트: Noto Sans KR (Bold·Regular, 행간 150%, 자간 0%) / 로고만 Inter Semi Bold
- 브랜드: Yellow #F6D552 (화면의 30~50% 면, 스플래시는 100%) / Yellow Deep #EBB745 (노랑 위 눌림) / Yellow Pale #FEF7D6 (흰 배경 위 선택·안내) / Amber #F3B348 (새 항목·추천 점만)
- 표면: White #FFFFFF (카드·시트) / Gray Surface #F5F6F4 (그룹 카드·입력창) / Gray Line #E6E6E3 (꼭 필요한 구분선만)
- 메인 CTA: 검정 #0B0B0B 버튼 + 흰 글자. 노랑 면 위 보조 CTA는 흰 버튼 + 검정 글자
- 글자: Primary #0B0B0B / Secondary #696969 (노랑 위 금지) / 노랑 위 보조 #3D3D3D / Tertiary #A6A6A6 (메타 정보만, 본문 금지). 노랑을 글자색으로 쓰지 않음
- 신호등: ● 양호 #067647 on #E3F8EC / ▲ 주의 #B54708 on #FFF1E3 / ■ 위험 #B42318 on #FEE4E2 / ○ 판단 보류는 회색. 색만으로 구분하지 않고 기호와 글자를 함께 표시
- 오류 문구: #B42318 글자 + 아이콘
- 모양: 카드 반경 20 / 바텀시트 상단 28 / 버튼 12 / 아이콘 타일 52px·반경 16. 그림자는 노랑 면 위 흰 카드에만

## 3. MVP 데이터 & 배포 제약
- 백엔드·DB·외부 API 키 없이 현실적인 한국어 Mock 데이터(2~3종 시나리오)로 동작한다.
- 발표 시연용 [예시 데이터 채우기] 버튼과 [오류 Fallback 체험] 토글을 반드시 포함한다.
- `npm run build` 가 에러 없이 통과해 Vercel CI/CD 자동 배포가 성공해야 한다.
