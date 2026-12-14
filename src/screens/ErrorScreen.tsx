import { SheetScreen } from '../components/Layout'
import { ActionButton } from '../components/States'
import type { Address } from '../mocks/types'

/**
 * 진단 실패 (diagnosis-report 요구사항 "진단 실패 처리")
 * 실패 문구 + [다시 시도] + 다른 방법. 선택한 조건과 주소는 그대로 둔다.
 * 문구: Notion Day 07 시나리오 1 실패 문구 · Figma 스토리보드 "진단리포트 로딩 실패" 155:7093
 */
export const ERROR_TEXT = {
  NETWORK: '로딩 실패! 네트워크를 확인해주세요',
  AI: '로딩 실패! 창을 닫고 다시 시도해주세요',
  TIMEOUT: '로딩 실패! 시간이 초과되었습니다',
  FORBIDDEN: '로딩 실패! 매니저에게 문의해주세요',
} as const
export type LoadFailCode = keyof typeof ERROR_TEXT
/** 실패 화면에 보여 줄 이유 (토스트는 짧은 ERROR_TEXT, 화면은 왜 실패했는지) */
export const ERROR_REASON: Record<LoadFailCode, string> = {
  NETWORK: '인터넷 연결이 끊겨 진단 자료를 받아 오지 못했어요. 와이파이나 데이터 연결을 확인하고 다시 시도해 주세요.',
  AI: 'AI가 이 건물의 판정을 끝내지 못했어요. 일시적인 오류일 수 있으니 창을 닫고 다시 시도해 주세요.',
  TIMEOUT: '진단이 정해진 시간 안에 끝나지 않았어요. 자료가 많거나 접속이 몰렸을 수 있으니 잠시 뒤 다시 시도해 주세요.',
  FORBIDDEN: '이 매물의 자료를 볼 수 있는 권한이 없어요. 매니저에게 문의해 주세요.',
}
const reasonFor = (message: string) => {
  const code = (Object.keys(ERROR_TEXT) as LoadFailCode[]).find((c) => ERROR_TEXT[c] === message)
  return code ? ERROR_REASON[code] : message
}
/** 시연용 [진단 로딩 실패 체험] 보기 */
export const LOAD_FAIL_OPTIONS: { code: LoadFailCode; label: string }[] = [
  { code: 'NETWORK', label: '네트워크 실패' },
  { code: 'AI', label: 'AI 판정 실패' },
  { code: 'TIMEOUT', label: '시간 초과' },
  { code: 'FORBIDDEN', label: '권한 없음' },
]

export function ErrorScreen({
  message,
  address,
  onRetry,
  retrying,
  onAnotherAddress,
}: {
  message: string
  address?: Address
  onRetry: () => void
  retrying: boolean
  onAnotherAddress: () => void
}) {
  return (
    <SheetScreen
      title="진단하지 못했어요"
      subtitle={address ? `${address.road} (${address.buildingName})` : undefined}
      footer={
        <ActionButton variant="secondary" onClick={onAnotherAddress}>
          다른 건물 진단하기
        </ActionButton>
      }
    >
      {/* 짧은 실패 문구는 토스트로, 화면에는 실패한 이유를 보통 글씨로 */}
      <section className="state card card--group" role="alert">
        <h2 className="report__h2">왜 실패했나요?</h2>
        <p className="error-reason">{reasonFor(message)}</p>
        <p className="caption" style={{ margin: 0 }}>
          입력하신 조건과 주소는 그대로 남아 있어요.
        </p>
        <ActionButton onClick={onRetry} pending={retrying} pendingLabel="다시 시도하는 중">
          다시 시도
        </ActionButton>
        <p className="caption" style={{ margin: 0 }}>
          계속 안 되면 아래 [다른 건물 진단하기] 로 다른 주소를 진단해 보세요.
        </p>
      </section>
    </SheetScreen>
  )
}
