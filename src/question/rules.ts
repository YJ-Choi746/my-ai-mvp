import type { Comp, DiagnosisResult, QuestionType } from '../mocks/types'

/** 질문 유형 3종 — 담당자와 처리 방식 (spec: 질문 유형 3종과 담당 안내) */
export const QUESTION_TYPES: { type: QuestionType; desc: string }[] = [
  { type: '데이터', desc: '빌디 매니저가 24시간 안에 무료로 답해요' },
  {
    type: '가격·거래',
    desc: '공인중개사 자격이 있는 빌디 매니저가 24시간 안에 무료로 답해요. 가격은 범위와 비교 거래로만 알려 드려요',
  },
  { type: '세금·법률', desc: '빌디는 직접 답하지 않고 제휴 전문가를 안내해요' },
]

/** 세금·법률은 파트너 안내만. "답변" 이라는 말을 쓰지 않는다 (design 결정 6) */
export const PARTNER_TEXT = '세금·법률은 빌디가 직접 답하지 않아요. 제휴 세무사·변호사를 안내해 드려요. 비용은 파트너에게 직접 내요.'
export const PARTNER_SOON = '제휴 전문가 목록은 곧 열려요.'

export const MAX_QUESTION = 500
export const PRIVACY_HINT = '주민등록번호·계좌번호 같은 개인정보는 적지 마세요'
export const PHONE_ERROR = '휴대폰 번호를 다시 확인해 주세요'
export const CONSENT_LABEL = '답변 알림을 받기 위한 개인정보 수집·이용 동의 (필수)'
export const CONSENT_DETAIL = [
  ['수집 항목', '휴대폰 번호'],
  ['이용 목적', '질문 답변 도착 알림(알림톡)'],
  ['보유 기간', '답변 알림을 보낸 뒤 30일'],
] as const
export const SEND_FAIL_TEXT = '질문을 보내지 못했어요. 입력하신 내용은 그대로 남아 있어요.'
export const SENT_GUIDE = '24시간 안에 답변이 오면 알림톡으로 알려 드려요'
export const ALREADY_SENT = '이 진단의 무료 질문은 이미 보냈어요'
export const WAITING_TITLE = '매니저가 확인하고 있어요'
export const WAITING_REASON = '보통 24시간 안에 답해요'
export const WAITLIST_LABEL = '심층 질문 5,000원 · 대기 신청'
export const WAITLIST_DONE = '대기 신청 완료'
export const WAITLIST_NOTICE = '아직 준비 중이에요. 오픈하면 가장 먼저 알려 드릴게요.'
export const WAITLIST_EVENT = 'deep_question_waitlist_click'

/** 숫자만 남긴다 */
export const normalizePhone = (v: string) => v.replace(/\D/g, '').slice(0, 11)

/** 010 으로 시작하는 11자리 */
export const isValidPhone = (digits: string) => /^010\d{8}$/.test(digits)

/** 01012345678 → 010-****-5678 */
export const maskPhone = (digits: string) => `${digits.slice(0, 3)}-****-${digits.slice(-4)}`

/** 질문 요약 (접수 완료 화면) */
export const summarize = (text: string, max = 60) => {
  const t = text.trim().replace(/\s+/g, ' ')
  return t.length > max ? `${t.slice(0, max)}…` : t
}

/** 접수한 질문. 연락처 원본은 넣지 않고 가린 번호만 둔다 (design 결정 3) */
export interface SentQuestion {
  type: Exclude<QuestionType, '세금·법률'>
  label: string | null
  text: string
  maskedPhone: string
}

export interface MockAnswer {
  author: string
  credential: string
  answeredAt: string
  /** 금액(억)은 본문에 쓰지 않는다. 금액은 range · comps 로만 (NFR-03) */
  body: string
  range: { min: number; max: number } | null
  comps: (Comp & { sourceName: string })[]
}

/** 받침에 맞는 조사 (은/는, 을/를) */
export function josa(word: string, withFinal: string, withoutFinal: string): string {
  const code = word.charCodeAt(word.length - 1) - 0xac00
  if (code < 0 || code > 11171) return `${word}${withoutFinal}`
  return `${word}${code % 28 ? withFinal : withoutFinal}`
}

/** 유형별 Mock 답변 */
export function buildMockAnswer(q: SentQuestion, result: DiagnosisResult): MockAnswer {
  const about = q.label ?? '문의하신 내용'
  if (q.type === '데이터') {
    return {
      author: '박서연',
      credential: '빌디 매니저',
      answeredAt: '오늘 오전 10:12',
      body: `${josa(about, '은', '는')} 건축물대장·실거래 같은 공개 자료에 나오지 않아요. 매도인 측에 임대차 계약서 사본과 최근 수선 내역을 요청해 보세요. 받으신 자료를 다시 보내 주시면 함께 살펴볼게요.`,
      range: null,
      comps: [],
    }
  }
  const sourceName = (ids: string[]) =>
    ids.map((id) => result.sources.find((s) => s.id === id)?.name).filter(Boolean).join(', ')
  const hasRange = result.priceRange !== null && result.comps.length >= 3
  const list = (hasRange ? result.comps : result.similarBuildings)
    .slice()
    .sort((a, b) => a.distanceM - b.distanceM)
    .slice(0, 3)
    .map((c) => ({ ...c, sourceName: sourceName(c.sourceIds) }))
  return {
    author: '이도윤',
    credential: '빌디 매니저 · 공인중개사',
    answeredAt: '오늘 오전 11:40',
    body: hasRange
      ? `${josa(about, '을', '를')} 반영한 단일 가격은 드리지 않아요. 주변 실거래로 보면 아래 범위 안에서 건물 상태와 임대 조건에 따라 달라져요.`
      : `이 건물은 최근 비교 거래가 적어 가격 범위를 내지 않았어요. 대신 비슷한 건물의 실제 거래를 참고로 드려요. 이 건물의 가격은 아니에요.`,
    range: hasRange && result.priceRange ? { min: result.priceRange.min, max: result.priceRange.max } : null,
    comps: list,
  }
}
