/**
 * Mock 진단 데이터 모양 — Notion Day 10 AI 기능 명세 ① 입력(risk_items[], price_range, comps[], unknowns[])을 따른다.
 * 실제 API 로 바꿀 때 화면 코드는 이 타입만 보도록 한다.
 */

export type ScenarioId = 'S1_ENOUGH' | 'S2_SHORTAGE' | 'S3_AI_FAIL'

export type DealType = '매매' | '전세' | '월세'
export type BuildingType = '꼬마빌딩' | '상가건물' | '업무용'

/** 모든 수치·문장은 출처를 하나 이상 가진다 (NFR-04) */
export interface Source {
  id: string
  name: string
  /** 기준일 YYYY-MM */
  asOf: string
}

export type Signal = 'safe' | 'caution' | 'danger' | 'hold'

export interface RiskItem {
  id: string
  label: string
  signal: Signal
  summary: string
  sourceIds: string[]
  /** 이 항목의 자료(예: 건축물대장)를 불러오지 못함 → "○ 확인 불가" + [다시 불러오기] */
  loadFailed?: boolean
}

export interface PriceRange {
  /** 억 원 */
  min: number
  max: number
  sourceIds: string[]
}

export interface Comp {
  id: string
  buildingType: BuildingType
  /** YYYY-MM */
  dealDate: string
  /** 억 원 */
  amount: number
  distanceM: number
  sourceIds: string[]
}

/** 질문 유형 3종 (US-06) */
export type QuestionType = '데이터' | '가격·거래' | '세금·법률'

/** 이 진단이 확인하지 못한 것 (US-04) */
export interface Unknown {
  id: string
  label: string
  /** 확인하지 못한 이유 1줄 */
  reason: string
  /** 질문 화면에서 미리 골라 둘 유형 (사용자가 바꿀 수 있음) */
  suggestedType: QuestionType
}

export interface Address {
  id: string
  road: string
  jibun: string
  buildingName: string
  district: string
  inBeta: boolean
  /** 베타 지역 밖 주소는 시나리오가 없다 */
  scenario: ScenarioId | null
  /** 시연용: 이 주소는 처음 진단할 때 건축물대장을 불러오지 못한다 */
  registryFails?: boolean
}

export interface DiagnosisResult {
  scenario: ScenarioId
  addressId: string
  signal: Signal
  /** AI 가 만든 쉬운 요약. AI 설명 실패 시 null → 규칙 결과로 표시 (NFR-09) */
  aiSummary: string | null
  /** 규칙 엔진 템플릿 문장 (항상 있음) */
  ruleSummary: string
  riskItems: RiskItem[]
  /** 비교 거래 2건 이하이면 null (US-03) */
  priceRange: PriceRange | null
  comps: Comp[]
  /** 데이터 부족 시 보여 줄 비슷한 건물 거래 */
  similarBuildings: Comp[]
  unknowns: Unknown[]
  /** 데이터 부족 시 "지금 확인할 수 없는 항목" */
  unavailable: string[]
  /** 매입 상담에서 확인할 질문 3가지 */
  questions: string[]
  sources: Source[]
}

export interface DiagnoseOptions {
  /** [오류 Fallback 체험] 토글 — AI 설명 실패로 처리 */
  forceAiFailure?: boolean
  /** 단계가 바뀔 때마다 호출 (0: 입력 확인, 1: AI 분석, 2: 결과 정리) */
  onStep?: (step: number) => void
  /** 단계당 지연(ms). 기본 1000 (합계 약 3초). 테스트에서는 0 */
  stepMs?: number
}

/** AI 대기 3단계 문구 (AI 3장면 기준: 입력 확인 중 → AI 분석 중 → 결과 정리 중) */
export const DIAGNOSIS_STEPS = ['입력 확인 중', 'AI 분석 중', '결과 정리 중'] as const
/** 화면에 보여 줄 예상 소요 시간 (단계당 1초 × 3) */
export const DIAGNOSIS_ESTIMATE_MS = 3000
