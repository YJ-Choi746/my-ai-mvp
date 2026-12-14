import type { Address, BuildingType, DiagnosisResult } from '../mocks/types'
import { CONFIDENCE_TEXT, SIGNAL_TEXT, buildReportView, formatEok } from '../report/view'

/**
 * 결과 알림톡 (result-notification, US-07 · NFR-07 · SCRUM-71)
 * 알림톡은 정보성 템플릿만. 광고성(시세 변동 알림)은 별도 선택 동의.
 */

/** 리포트 맨 아래 [결과 저장하기] → 카카오톡 받기 · 내 계정에 저장 중 고르기 */
export const SAVE_CTA = '결과 저장하기'
export const SAVE_SHEET_TITLE = '결과를 어떻게 남길까요?'
export const NOTIFY_CTA = '카카오톡으로 받기'
export const NOTIFY_CTA_DESC = '번호만 입력, 로그인 없이. 진단 요약과 리포트 링크를 보내 드려요.'
export const ACCOUNT_CTA = '내 계정에 저장'
export const ACCOUNT_CTA_DESC = '로그인·회원가입. 다른 기기에서도 다시 볼 수 있어요.'

export const NOTIFY_CONSENT_LABEL = '진단 결과 알림 수신 동의 (정보성 · 필수)'
export const NOTIFY_CONSENT_DETAIL = [
  ['받는 내용', '이 진단의 결과 요약과 리포트 링크, 이 진단으로 보낸 질문의 답변 도착 안내'],
  ['수집 항목', '휴대폰 번호'],
  ['이용 목적', '진단 결과·답변 알림톡 발송'],
  ['보유 기간', '알림을 보낸 뒤 30일'],
] as const
export const MARKETING_LABEL = '시세 변동 알림 받기 (광고성 · 선택)'
export const MARKETING_NOTE = '이 건물 주변 거래가 바뀌면 알려 드려요. 동의하지 않아도 결과 알림톡은 받을 수 있어요.'

export const NOTIFY_SENT_TITLE = '알림톡을 보냈어요'
export const NOTIFY_INBOX_TITLE = '알림함에 저장했어요'
export const NOTIFY_FAIL_TEXT = '알림톡을 보내지 못해 사이트 알림함에 저장했어요. 같은 내용을 아래에서 볼 수 있어요.'
export const NOTIFY_PREVIEW_NOTE = '받는 분 카카오톡에 이렇게 보여요 (시연용 미리보기)'
export const INFO_FOOTER = '진단을 요청하신 분께 보내는 정보성 안내예요.'
/** 정보성 템플릿에 들어가면 안 되는 광고 문구 (테스트에서 확인) */
export const AD_WORDS = ['광고', '할인', '이벤트', '특가', '쿠폰', '혜택']

export interface NotifyMessage {
  title: string
  lines: string[]
  linkLabel: string
  footer: string
}

export interface NotifyRecord {
  maskedPhone: string
  status: 'sent' | 'inbox'
  /** 보낸(또는 저장한) 시각 */
  at: number
  marketing: boolean
  message: NotifyMessage
}

/** 정보성 알림톡 템플릿 */
export function buildNotifyMessage(
  result: DiagnosisResult,
  address: Address,
  buildingType: BuildingType | null,
): NotifyMessage {
  const v = buildReportView(result)
  return {
    title: '[빌디] 진단 결과 안내',
    lines: [
      `${buildingType ?? '건물'} · ${address.road}`,
      `종합 판단: ${SIGNAL_TEXT[v.signal]} (${CONFIDENCE_TEXT[v.confidence]})`,
      v.priceRange
        ? `참고 시세: ${formatEok(v.priceRange.min).replace(' 원', '')} ~ ${formatEok(v.priceRange.max)} (비교 거래 ${v.comps.length}건)`
        : '참고 시세: 비교 거래가 부족해 판단을 보류했어요',
      `상담에서 확인할 질문 ${v.questions.length}가지와 근거 출처는 리포트에서 볼 수 있어요.`,
    ],
    linkLabel: '리포트 다시 보기',
    footer: INFO_FOOTER,
  }
}

export const formatTime = (ms: number) =>
  new Date(ms).toLocaleTimeString('ko-KR', { hour: 'numeric', minute: '2-digit' })
