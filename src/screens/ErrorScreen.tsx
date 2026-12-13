import { SheetScreen } from '../components/Layout'
import { ActionButton, ErrorState } from '../components/States'
import type { Address } from '../mocks/types'

/**
 * 진단 실패 (diagnosis-report 요구사항 "진단 실패 처리")
 * 실패 문구 + [다시 시도] + 다른 방법. 선택한 조건과 주소는 그대로 둔다.
 * 문구: Notion Day 07 시나리오 1 실패 문구 · Figma 스토리보드 "진단리포트 로딩 실패" 155:7093
 */
export const ERROR_TEXT = {
  NETWORK: '연결이 끊겼어요. 입력하신 조건은 그대로 남아 있어요.',
  TIMEOUT: '진단이 평소보다 오래 걸려요. 다시 시도해 주세요.',
} as const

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
      <ErrorState
        message={message}
        onRetry={onRetry}
        retrying={retrying}
        alternative={
          <p className="caption" style={{ margin: 0 }}>
            계속 안 되면 아래 [다른 건물 진단하기] 로 다른 주소를 진단해 보세요.
          </p>
        }
      />
    </SheetScreen>
  )
}
