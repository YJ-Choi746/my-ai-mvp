import type { Address } from './types'

/**
 * 베타 지역: 서울 마포구·성동구·강남구 (가정 — Notion·Jira 에 구 이름이 없음. 정해지면 이 값만 바꾼다)
 * 주소와 건물명은 모두 시연용으로 지어낸 값이다.
 */
export const BETA_DISTRICTS = ['마포구', '성동구', '강남구'] as const

export const ADDRESSES: Address[] = [
  {
    id: 'A1',
    road: '서울 마포구 와우산로 120',
    jibun: '서울 마포구 서교동 345-12',
    buildingName: '서교 빌딩',
    district: '마포구',
    inBeta: true,
    scenario: 'S1_ENOUGH',
  },
  {
    id: 'A2',
    road: '서울 강남구 학동로 210',
    jibun: '서울 강남구 논현동 98-3',
    buildingName: '논현 스퀘어',
    district: '강남구',
    inBeta: true,
    scenario: 'S1_ENOUGH',
    // 시연용: 건축물대장 일부 실패 (data-shortage "일부 자료를 못 불러온 항목")
    registryFails: true,
  },
  {
    id: 'A3',
    road: '서울 성동구 성수이로 77',
    jibun: '서울 성동구 성수동2가 301-5',
    buildingName: '성수 공방빌딩',
    district: '성동구',
    inBeta: true,
    scenario: 'S2_SHORTAGE',
  },
  {
    id: 'A4',
    road: '서울 마포구 망원로 45',
    jibun: '서울 마포구 망원동 412-7',
    buildingName: '망원 상가',
    district: '마포구',
    inBeta: true,
    scenario: 'S2_SHORTAGE',
  },
  {
    id: 'A5',
    road: '서울 강남구 도산대로 330',
    jibun: '서울 강남구 신사동 560-2',
    buildingName: '도산 타워',
    district: '강남구',
    inBeta: true,
    scenario: 'S3_AI_FAIL',
  },
  {
    id: 'X1',
    road: '서울 용산구 이태원로 250',
    jibun: '서울 용산구 한남동 72-1',
    buildingName: '한남 빌딩',
    district: '용산구',
    inBeta: false,
    scenario: null,
  },
]

/** 도로명·지번·건물명으로 검색 (공백 무시, 부분 일치) */
export function searchAddresses(query: string): Address[] {
  const q = query.replace(/\s+/g, '')
  if (!q) return []
  return ADDRESSES.filter((a) =>
    [a.road, a.jibun, a.buildingName].some((field) => field.replace(/\s+/g, '').includes(q)),
  )
}

export function getAddress(id: string): Address | undefined {
  return ADDRESSES.find((a) => a.id === id)
}

/** [예시 데이터 채우기] 값 — 시나리오 ① */
export const SAMPLE_DRAFT = {
  dealType: '매매',
  buildingType: '꼬마빌딩',
  budgetEok: 40,
  addressId: 'A1',
} as const
