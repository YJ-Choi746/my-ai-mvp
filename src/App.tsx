import { useCallback, useEffect, useRef, useState } from 'react'
import { DemoPanel } from './components/DemoPanel'
import { getAddress } from './mocks/addresses'
import { DiagnoseError, diagnose } from './mocks/diagnose'
import type { DiagnosisResult } from './mocks/types'
import { AddressScreen } from './screens/AddressScreen'
import { ConditionScreen } from './screens/ConditionScreen'
import { ERROR_TEXT, ErrorScreen } from './screens/ErrorScreen'
import { LoadingScreen } from './screens/LoadingScreen'
import { ReportScreen } from './screens/ReportScreen'
import { SplashScreen } from './screens/SplashScreen'
import { DemoProvider, useDemo } from './state/DemoContext'
import { useSingleFlight } from './state/useSingleFlight'

/** 화면 전환은 상태 값으로 처리 (app-shell design 결정 2: 라우터 없음) */
type Screen = 'splash' | 'conditions' | 'address' | 'diagnosis'

type Phase =
  | { kind: 'loading'; step: number }
  /** 진단 끝. opened 가 false 면 로딩 화면에서 모든 단계 ✓ + [리포트 보기] 활성 */
  | { kind: 'done'; result: DiagnosisResult; opened: boolean }
  | { kind: 'error'; message: string }

/** 이 시간 안에 끝나지 않으면 시간 초과 오류 */
export const DIAGNOSIS_TIMEOUT_MS = 15_000
/** 모든 단계 ✓ 를 보여 준 뒤 리포트를 자동으로 여는 시간 */
export const AUTO_OPEN_MS = 700

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash')
  // [예시 데이터 채우기] 를 누르면 바로 진단을 시작할 수 있는 주소 화면으로 이동
  const onSampleFilled = useCallback(() => setScreen('address'), [])

  return (
    <DemoProvider onSampleFilled={onSampleFilled}>
      <div className={`app app--${screen}`}>
        <Flow screen={screen} setScreen={setScreen} />
        <DemoPanel />
      </div>
    </DemoProvider>
  )
}

function errorMessage(e: unknown): string {
  if (e instanceof DiagnoseError) {
    if (e.code === 'NETWORK' || e.code === 'TIMEOUT') return ERROR_TEXT[e.code]
    return e.message
  }
  return ERROR_TEXT.NETWORK
}

function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new DiagnoseError('TIMEOUT', ERROR_TEXT.TIMEOUT)), ms)
    p.then(
      (v) => {
        clearTimeout(t)
        resolve(v)
      },
      (err) => {
        clearTimeout(t)
        reject(err)
      },
    )
  })
}

function Flow({ screen, setScreen }: { screen: Screen; setScreen: (s: Screen) => void }) {
  const { draft, setDraft, failNext } = useDemo()
  const [phase, setPhase] = useState<Phase>({ kind: 'loading', step: 0 })
  // 이전 진단의 늦은 응답이 새 화면을 덮지 않도록 실행 번호로 구분
  const runId = useRef(0)

  const startDiagnosis = useCallback(async () => {
    if (!draft.addressId) return
    const id = ++runId.current
    setScreen('diagnosis')
    setPhase({ kind: 'loading', step: 0 })
    try {
      const result = await withTimeout(
        diagnose(draft.addressId, {
          forceAiFailure: failNext,
          onStep: (step) => {
            if (id === runId.current) setPhase({ kind: 'loading', step })
          },
        }),
        DIAGNOSIS_TIMEOUT_MS,
      )
      if (id === runId.current) setPhase({ kind: 'done', result, opened: false })
    } catch (e) {
      if (id === runId.current) setPhase({ kind: 'error', message: errorMessage(e) })
    }
  }, [draft.addressId, failNext, setScreen])

  const [run, pending] = useSingleFlight(startDiagnosis)

  const openReport = useCallback(
    () => setPhase((p) => (p.kind === 'done' ? { ...p, opened: true } : p)),
    [],
  )

  // 모든 단계가 끝나면 잠깐 ✓ 를 보여 준 뒤 리포트를 연다
  const doneNotOpened = phase.kind === 'done' && !phase.opened
  useEffect(() => {
    if (!doneNotOpened) return
    const t = setTimeout(openReport, AUTO_OPEN_MS)
    return () => clearTimeout(t)
  }, [doneNotOpened, openReport])

  const anotherAddress = () => {
    runId.current++
    setDraft({ addressId: null })
    setScreen('address')
  }

  switch (screen) {
    case 'splash':
      return <SplashScreen onStart={() => setScreen('conditions')} />
    case 'conditions':
      return <ConditionScreen onBack={() => setScreen('splash')} onNext={() => setScreen('address')} />
    case 'address':
      return <AddressScreen onBack={() => setScreen('conditions')} onStart={() => void run()} starting={pending} />
    case 'diagnosis': {
      const address = draft.addressId ? getAddress(draft.addressId) : undefined
      if (phase.kind === 'error') {
        return (
          <ErrorScreen
            message={phase.message}
            address={address}
            onRetry={() => void run()}
            retrying={pending}
            onAnotherAddress={anotherAddress}
          />
        )
      }
      if (phase.kind === 'done' && phase.opened && address) {
        return (
          <ReportScreen
            result={phase.result}
            address={address}
            buildingType={draft.buildingType}
            dealType={draft.dealType}
            onRegenerate={() => void run()}
            regenerating={pending}
            onAnotherAddress={anotherAddress}
          />
        )
      }
      return (
        <LoadingScreen
          current={phase.kind === 'loading' ? phase.step : 0}
          done={phase.kind === 'done'}
          onOpenReport={openReport}
        />
      )
    }
  }
}
