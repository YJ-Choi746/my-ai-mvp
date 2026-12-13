import { SheetScreen } from '../components/Layout'
import { ActionButton, ErrorState, LoadingSteps } from '../components/States'
import { getAddress } from '../mocks/addresses'
import { DIAGNOSIS_STEPS, type DiagnosisResult, type Signal } from '../mocks/types'

/**
 * 임시 진단 화면 — diagnosis-report Change 에서 로딩·리포트 화면으로 바뀐다.
 * 지금은 진단이 한 번 시작되는지, Fallback 토글이 동작하는지만 보여 준다.
 */

export type DiagnosisPhase =
  | { kind: 'loading'; step: number }
  | { kind: 'done'; result: DiagnosisResult }
  | { kind: 'error'; message: string }

const SIGNAL_LABEL: Record<Signal, string> = {
  safe: '● 양호',
  caution: '▲ 주의',
  danger: '■ 위험',
  hold: '○ 판단 보류',
}

export function DiagnosisScreen({
  phase,
  addressId,
  onRetry,
  retrying,
  onAnotherAddress,
}: {
  phase: DiagnosisPhase
  addressId: string | null
  onRetry: () => void
  retrying: boolean
  onAnotherAddress: () => void
}) {
  const address = addressId ? getAddress(addressId) : undefined
  return (
    <SheetScreen
      title={phase.kind === 'loading' ? '진단 중' : '진단 결과'}
      subtitle={address ? `${address.road} (${address.buildingName})` : undefined}
      footer={
        <ActionButton variant="secondary" disabled={phase.kind === 'loading'} onClick={onAnotherAddress}>
          다른 건물 진단하기
        </ActionButton>
      }
    >
      <p className="caption" style={{ margin: 0 }}>
        개발용 임시 화면 · 리포트 화면은 diagnosis-report Change 에서 만들어요
      </p>

      {phase.kind === 'loading' && <LoadingSteps steps={DIAGNOSIS_STEPS} current={phase.step} />}

      {phase.kind === 'error' && (
        <ErrorState
          message={phase.message}
          onRetry={onRetry}
          retrying={retrying}
          alternative={<p className="caption">다른 주소로 진단하려면 아래 [다른 건물 진단하기] 를 눌러 주세요.</p>}
        />
      )}

      {phase.kind === 'done' && (
        <section className="card card--group state" aria-label="진단 결과 미리보기">
          <p className="caption" style={{ margin: 0 }}>
            진단 완료 · 출처 {phase.result.sources.length}건 · 기준일{' '}
            {phase.result.sources[0]?.asOf.replace('-', '년 ')}월
          </p>
          <span className={`signal signal--${phase.result.signal}`}>{SIGNAL_LABEL[phase.result.signal]}</span>
          {phase.result.aiSummary ? (
            <p style={{ margin: 0 }}>{phase.result.aiSummary}</p>
          ) : (
            <>
              <p className="error-text">
                <span aria-hidden="true">⚠</span>
                <span>쉬운 설명을 만들지 못했어요. 원문 자료를 함께 보여 드려요.</span>
              </p>
              <p style={{ margin: 0 }}>{phase.result.ruleSummary}</p>
              <ActionButton variant="secondary" onClick={onRetry} pending={retrying} pendingLabel="다시 만드는 중">
                설명 다시 만들기
              </ActionButton>
            </>
          )}
        </section>
      )}
    </SheetScreen>
  )
}
