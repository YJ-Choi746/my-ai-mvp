import { useCallback, useState } from 'react'
import { ActionButton, EmptyState, ErrorState, LoadingSteps } from '../components/States'
import { getAddress } from '../mocks/addresses'
import { DiagnoseError, diagnose } from '../mocks/diagnose'
import { DIAGNOSIS_STEPS, type DiagnosisResult, type Signal } from '../mocks/types'
import { isDraftReady, useDemo } from '../state/DemoContext'
import { useSingleFlight } from '../state/useSingleFlight'

/**
 * 임시 확인 화면 (app-shell-and-demo 전용).
 * 앱 틀·시연 컨트롤·5대 상태를 확인하기 위한 화면이며,
 * address-input / diagnosis-report / data-shortage Change 에서 실제 화면으로 바뀐다.
 */

const SIGNAL_LABEL: Record<Signal, string> = {
  safe: '● 양호',
  caution: '▲ 주의',
  danger: '■ 위험',
  hold: '○ 판단 보류',
}

type Phase =
  | { kind: 'idle' }
  | { kind: 'loading'; step: number }
  | { kind: 'done'; result: DiagnosisResult }
  | { kind: 'error'; message: string }

export function ShellPreview() {
  const { draft, failNext, fillSample } = useDemo()
  const [phase, setPhase] = useState<Phase>({ kind: 'idle' })
  const address = draft.addressId ? getAddress(draft.addressId) : undefined
  const ready = isDraftReady(draft)

  const start = useCallback(async () => {
    if (!draft.addressId) return
    setPhase({ kind: 'loading', step: 0 })
    try {
      const result = await diagnose(draft.addressId, {
        forceAiFailure: failNext,
        onStep: (step) => setPhase({ kind: 'loading', step }),
      })
      setPhase({ kind: 'done', result })
    } catch (e) {
      setPhase({
        kind: 'error',
        message: e instanceof DiagnoseError ? e.message : '연결이 끊겼어요. 입력하신 조건은 그대로 남아 있어요.',
      })
    }
  }, [draft.addressId, failNext])

  const [run, pending] = useSingleFlight(start)

  return (
    <>
      <div className="app__top">
        <p className="app__logo">Buildy 빌디</p>
        <h1 className="headline" style={{ marginTop: 12 }}>
          3분 무료 매입 진단
        </h1>
        <p className="on-yellow-sub" style={{ margin: '4px 0 0' }}>
          출처가 있는 정보만 보여 드려요
        </p>
      </div>

      <main className="app__sheet">
        <p className="caption">개발용 임시 화면 · 실제 화면은 다음 Change 에서 만들어요</p>

        {!ready && phase.kind === 'idle' && (
          <EmptyState
            title="아직 진단할 건물이 없어요"
            reason="거래 유형, 건물 유형, 주소를 고르면 진단을 시작할 수 있어요."
            action={
              <ActionButton variant="secondary" onClick={fillSample}>
                예시 데이터 채우기
              </ActionButton>
            }
          />
        )}

        {ready && (
          <section className="card card--group" aria-label="진단 조건">
            <p style={{ margin: 0 }}>
              <strong>{draft.dealType}</strong> · {draft.buildingType} · 최대 {draft.budgetEok}억 원
            </p>
            <p className="text-secondary" style={{ margin: '4px 0 0' }}>
              {address?.road} ({address?.buildingName})
            </p>
          </section>
        )}

        {phase.kind === 'loading' && <LoadingSteps steps={DIAGNOSIS_STEPS} current={phase.step} />}

        {phase.kind === 'error' && (
          <ErrorState
            message={phase.message}
            onRetry={() => void run()}
            retrying={pending}
            alternative={<p className="caption">다른 주소로 진단하려면 예시 데이터를 다시 채워 보세요.</p>}
          />
        )}

        {phase.kind === 'done' && <ResultPreview result={phase.result} onRetry={() => void run()} pending={pending} />}

        <ActionButton disabled={!ready} pending={pending} pendingLabel="진단 중이에요" onClick={() => void run()}>
          무료 진단 받기
        </ActionButton>
      </main>
    </>
  )
}

function ResultPreview({
  result,
  onRetry,
  pending,
}: {
  result: DiagnosisResult
  onRetry: () => void
  pending: boolean
}) {
  const signalClass = `signal signal--${result.signal}`
  return (
    <section className="card card--group state" aria-label="진단 결과 미리보기">
      <p className="caption" style={{ margin: 0 }}>
        진단 완료 · 출처 {result.sources.length}건 · 기준일 {result.sources[0]?.asOf.replace('-', '년 ')}월
      </p>
      <span className={signalClass}>{SIGNAL_LABEL[result.signal]}</span>
      {result.aiSummary ? (
        <p style={{ margin: 0 }}>{result.aiSummary}</p>
      ) : (
        <>
          <p className="error-text">
            <span aria-hidden="true">⚠</span>
            <span>쉬운 설명을 만들지 못했어요. 원문 자료를 함께 보여 드려요.</span>
          </p>
          <p style={{ margin: 0 }}>{result.ruleSummary}</p>
          <ActionButton variant="secondary" onClick={onRetry} pending={pending} pendingLabel="다시 만드는 중">
            설명 다시 만들기
          </ActionButton>
        </>
      )}
    </section>
  )
}
