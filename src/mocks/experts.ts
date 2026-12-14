/**
 * 전문가 찾기 → 상세 → 예약 → 결제 (Figma D1-3 ~ D1-3-5) 시연용 데이터.
 * 이름·실적·후기는 Figma 시안의 예시 값이며 실제 사람이 아니다.
 */
export interface Expert {
  id: string
  name: string
  field: string
  stats: string
  /** 상세 화면 부제 */
  detailSub: string
  intro: string
  cases: string
  rating: string
  region: string
  /** 소속·경력 한 줄 (예시) */
  badge: string
  topics: string[]
  review: { quote: string; who: string }
}

/** 상담 종류와 가격 (Figma 전문가 상세의 "상담 금액") */
export const PLANS = [
  {
    id: 'quick',
    label: '간단 질문 1개',
    desc: '15분 상담 · 질문 1개에 답해 드려요',
    price: 5_000,
    times: ['14:00 - 14:15', '14:15 - 14:30', '14:30 - 14:45'],
  },
  {
    id: 'package',
    label: '패키지 (질문지 응답 + 매물 추천)',
    desc: '첫 상담 1시간 + 추가 상담 가능',
    price: 300_000,
    times: ['14:00 - 15:00', '15:00 - 16:00', '16:00 - 17:00'],
  },
] as const
export type PlanId = (typeof PLANS)[number]['id']
export const getPlan = (id: PlanId) => PLANS.find((p) => p.id === id)!
export const MIN_PRICE = Math.min(...PLANS.map((p) => p.price))

export const EXPERTS: Expert[] = [
  {
    id: 'E1',
    name: '김민수 전문가',
    field: '전세 계약 · 권리관계 확인',
    stats: '상담 120건 · 후기 4.9 (48) · 공인중개사',
    detailSub: '강남구 · 매매 계약 / 권리관계',
    badge: '강남구 한빛 사무소 공인중개사, 7년',
    intro: '“7년의 경력으로 궁금증을 풀어드리겠습니다”',
    cases: '120건',
    rating: '4.9 / 5',
    region: '강남구',
    topics: ['매물 리스크와 권리관계 점검', '참고 시세 및 보증보험 조건', '질문지 기반 계약 특약 확인'],
    review: {
      quote: '“계약 전에 확인할 질문을 구체적으로 정리할 수 있었어요. 꼼꼼하게 답변해주시고 시중에서 알기 힘든 정보를 알려주십니다.”',
      who: '고라니님, 57세, 꼬마빌딩 매매',
    },
  },
  {
    id: 'E2',
    name: '이지현 전문가',
    field: '보증보험 · 계약 특약 점검',
    stats: '상담 86건 · 후기 4.8 (32) · 부동산권리분석사',
    detailSub: '강남구 · 보증보험 / 계약 특약',
    badge: '강남구 권리분석 사무소 부동산권리분석사, 5년',
    intro: '“보증보험 조건과 특약 문구까지 함께 점검해 드려요”',
    cases: '86건',
    rating: '4.8 / 5',
    region: '강남구',
    topics: ['보증보험 가입 조건 확인', '계약서 특약 문구 점검', '진단 리포트의 질문'],
    review: { quote: '“특약에 넣을 문구를 바로 받아 볼 수 있어서 좋았어요.”', who: '두루미님, 42세, 상가 매매' },
  },
]

export const getExpert = (id: string) => EXPERTS.find((e) => e.id === id)
export const formatWon = (n: number) => `${n.toLocaleString('ko-KR')}원`

/** 예약 가능 날짜: 내일부터 3일 (Figma 는 12/10 목 ~ 12/12 토 예시) */
export function bookingDates(from = new Date()): { key: string; short: string; long: string }[] {
  return [1, 2, 3].map((d) => {
    const t = new Date(from.getFullYear(), from.getMonth(), from.getDate() + d)
    const wd = t.toLocaleDateString('ko-KR', { weekday: 'short' })
    return {
      key: `${t.getMonth() + 1}-${t.getDate()}`,
      short: `${t.getMonth() + 1}/${t.getDate()} ${wd}`,
      long: `${t.getMonth() + 1}월 ${t.getDate()}일 (${wd})`,
    }
  })
}

/** 결제 Mock: 실제 결제·카드 정보 없음. fail 이면 실패([오류 체험]) */
export async function payMock({ fail = false, delayMs = 900 }: { fail?: boolean; delayMs?: number } = {}) {
  await new Promise((r) => setTimeout(r, delayMs))
  if (fail) throw new Error('PAY_FAILED')
}
