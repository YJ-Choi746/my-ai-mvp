import type { DiagnosisResult, ScenarioId, Source, Unknown } from './types'

/**
 * 한국어 Mock 진단 시나리오 3종. 수치는 모두 시연용 가상 값이며 출처명은 실제 공공 자료 이름을 빌려 쓴다.
 * 기준일은 2026년 11월로 통일.
 */

const AS_OF = '2026-11'

/** 매입 상담에서 확인할 질문 (Notion US-04 예시 기준) */
const PURCHASE_QUESTIONS = [
  '현재 임차인의 계약 기간과 임대료 조건은 어떻게 되나요?',
  '내부 하자나 최근 수선 이력이 있나요?',
  '주변에 예정된 개발 계획이 있나요?',
]

/** 이 진단이 모르는 것 — Notion US-04 예시 (매입 기준) */
const UNKNOWN_TENANT: Unknown = {
  id: 'u-tenant',
  label: '임차인 계약 조건',
  reason: '임대차 계약서는 공개 자료가 아니라 확인하지 못했어요.',
  suggestedType: '데이터',
}
const UNKNOWN_DEFECT: Unknown = {
  id: 'u-defect',
  label: '내부 하자·수선 이력',
  reason: '건물 내부 상태는 공개 자료에 나오지 않아요.',
  suggestedType: '데이터',
}
const UNKNOWN_DEV: Unknown = {
  id: 'u-dev',
  label: '주변 개발 계획',
  reason: '확정 전 개발 계획은 공개 자료로 알 수 없어요.',
  suggestedType: '가격·거래',
}
const UNKNOWN_TAX: Unknown = {
  id: 'u-tax',
  label: '취득세·보유세 부담',
  reason: '세금은 사는 사람의 상황에 따라 달라 계산하지 않았어요.',
  suggestedType: '세금·법률',
}

const SRC: Record<string, Source> = {
  molit: { id: 'molit', name: '국토교통부 실거래가 공개시스템', asOf: AS_OF },
  registry: { id: 'registry', name: '건축물대장 (세움터)', asOf: AS_OF },
  landuse: { id: 'landuse', name: '토지이음 토지이용계획', asOf: AS_OF },
  vacancy: { id: 'vacancy', name: '한국부동산원 상업용부동산 임대동향', asOf: '2026-09' },
}

/** ① 데이터 충분 — 비교 거래 4건, 종합 주의 */
const S1: Omit<DiagnosisResult, 'addressId'> = {
  scenario: 'S1_ENOUGH',
  signal: 'caution',
  aiSummary:
    '최근 3년 주변 거래가 꾸준해 가격 범위를 계산할 수 있어요. 다만 준공 32년 차라 수선 비용을 함께 확인하는 게 좋아요.',
  ruleSummary: '비교 거래 4건 · 건물 노후도 주의 · 위반건축물 표시 없음',
  riskItems: [
    {
      id: 'age',
      label: '건물 노후도',
      signal: 'caution',
      summary: '1994년 사용 승인, 32년 차예요. 외벽·설비 수선 이력을 확인해 보세요.',
      sourceIds: ['registry'],
    },
    {
      id: 'violation',
      label: '위반건축물 여부',
      signal: 'safe',
      summary: '건축물대장에 위반건축물 표시가 없어요.',
      sourceIds: ['registry'],
    },
    {
      id: 'trend',
      label: '주변 거래 추이',
      signal: 'caution',
      summary: '반경 500m 꼬마빌딩 거래가 1년 전보다 줄었어요.',
      sourceIds: ['molit'],
    },
    {
      id: 'zoning',
      label: '용도지역',
      signal: 'safe',
      summary: '제2종 일반주거지역이에요. 근린생활시설로 쓰고 있어요.',
      sourceIds: ['landuse'],
    },
  ],
  priceRange: { min: 38, max: 44, sourceIds: ['molit'] },
  comps: [
    { id: 'c1', buildingType: '꼬마빌딩', dealDate: '2026-08', amount: 41.5, distanceM: 180, sourceIds: ['molit'] },
    { id: 'c2', buildingType: '꼬마빌딩', dealDate: '2026-03', amount: 39, distanceM: 320, sourceIds: ['molit'] },
    { id: 'c3', buildingType: '상가건물', dealDate: '2025-11', amount: 43.2, distanceM: 410, sourceIds: ['molit'] },
    { id: 'c4', buildingType: '꼬마빌딩', dealDate: '2025-06', amount: 37.8, distanceM: 470, sourceIds: ['molit'] },
  ],
  similarBuildings: [],
  unknowns: [UNKNOWN_TENANT, UNKNOWN_DEFECT, UNKNOWN_DEV, UNKNOWN_TAX],
  unavailable: [],
  questions: PURCHASE_QUESTIONS,
  sources: [SRC.molit, SRC.registry, SRC.landuse],
}

/** ② 데이터 부족 — 비교 거래 2건, 판단 보류 */
const S2: Omit<DiagnosisResult, 'addressId'> = {
  scenario: 'S2_SHORTAGE',
  signal: 'hold',
  aiSummary:
    '최근 거래가 적어 가격 범위를 계산하지 못했어요. 비슷한 건물 3곳의 거래를 대신 참고해 보세요.',
  ruleSummary: '비교 거래 2건 (3건 미만) · 가격 범위 계산 불가',
  riskItems: [
    {
      id: 'age',
      label: '건물 노후도',
      signal: 'safe',
      summary: '2012년 사용 승인, 14년 차예요.',
      sourceIds: ['registry'],
    },
    {
      id: 'vacancy',
      label: '주변 공실률',
      signal: 'caution',
      summary: '이 지역 소규모 상가 공실률이 서울 평균보다 높아요.',
      sourceIds: ['vacancy'],
    },
  ],
  priceRange: null,
  comps: [
    { id: 'c1', buildingType: '상가건물', dealDate: '2025-02', amount: 27.4, distanceM: 260, sourceIds: ['molit'] },
    { id: 'c2', buildingType: '꼬마빌딩', dealDate: '2024-09', amount: 31, distanceM: 480, sourceIds: ['molit'] },
  ],
  similarBuildings: [
    { id: 's1', buildingType: '꼬마빌딩', dealDate: '2026-07', amount: 33.5, distanceM: 850, sourceIds: ['molit'] },
    { id: 's2', buildingType: '상가건물', dealDate: '2026-02', amount: 29.8, distanceM: 1100, sourceIds: ['molit'] },
    { id: 's3', buildingType: '꼬마빌딩', dealDate: '2025-10', amount: 35, distanceM: 1300, sourceIds: ['molit'] },
  ],
  unknowns: [
    {
      id: 'u-nodeal',
      label: '최근 거래가 없었던 이유',
      reason: '거래가 적어 공개 자료만으로는 이유를 알 수 없어요.',
      suggestedType: '가격·거래',
    },
    UNKNOWN_TENANT,
    UNKNOWN_DEFECT,
  ],
  unavailable: ['이 건물과 비교할 수 있는 면적·거래 시점의 거래 사례', '최근 임대 시세와 공실 기간', '현재 임대차 계약 조건의 적정성'],
  questions: [
    '최근 이 건물이나 주변에서 거래가 없었던 이유가 있나요?',
    '현재 공실과 임차인 구성은 어떻게 되나요?',
    '내부 하자나 최근 수선 이력이 있나요?',
  ],
  sources: [SRC.molit, SRC.registry, SRC.vacancy],
}

/** ③ AI 설명 실패 — 규칙 결과는 있고 AI 요약만 없음 */
const S3: Omit<DiagnosisResult, 'addressId'> = {
  ...S1,
  scenario: 'S3_AI_FAIL',
  signal: 'danger',
  aiSummary: null,
  ruleSummary: '비교 거래 3건 · 위반건축물 표시 있음',
  questions: [
    '위반건축물(옥상 증축) 시정 명령이나 이행강제금이 있나요?',
    '현재 임차인의 계약 기간과 임대료 조건은 어떻게 되나요?',
    '주변에 예정된 개발 계획이 있나요?',
  ],
  riskItems: [
    {
      id: 'violation',
      label: '위반건축물 여부',
      signal: 'danger',
      summary: '건축물대장에 위반건축물 표시가 있어요 (옥상 증축).',
      sourceIds: ['registry'],
    },
    {
      id: 'age',
      label: '건물 노후도',
      signal: 'caution',
      summary: '2001년 사용 승인, 25년 차예요.',
      sourceIds: ['registry'],
    },
  ],
  priceRange: { min: 62, max: 71, sourceIds: ['molit'] },
  comps: [
    { id: 'c1', buildingType: '꼬마빌딩', dealDate: '2026-06', amount: 68, distanceM: 210, sourceIds: ['molit'] },
    { id: 'c2', buildingType: '업무용', dealDate: '2026-01', amount: 64.5, distanceM: 390, sourceIds: ['molit'] },
    { id: 'c3', buildingType: '꼬마빌딩', dealDate: '2025-09', amount: 70.2, distanceM: 440, sourceIds: ['molit'] },
  ],
  sources: [SRC.molit, SRC.registry],
}

export const SCENARIOS: Record<ScenarioId, Omit<DiagnosisResult, 'addressId'>> = {
  S1_ENOUGH: S1,
  S2_SHORTAGE: S2,
  S3_AI_FAIL: S3,
}

/** 비교 거래가 이 수 미만이면 데이터 부족 (US-03 "3건 미만") */
export const MIN_COMPS = 3
