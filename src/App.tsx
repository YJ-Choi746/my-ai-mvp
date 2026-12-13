import { useCallback, useRef, useState } from 'react'
import { DemoPanel } from './components/DemoPanel'
import { DiagnoseError, diagnose } from './mocks/diagnose'
import { AddressScreen } from './screens/AddressScreen'
import { ConditionScreen } from './screens/ConditionScreen'
import { DiagnosisScreen, type DiagnosisPhase } from './screens/DiagnosisScreen'
import { SplashScreen } from './screens/SplashScreen'
import { DemoProvider, useDemo } from './state/DemoContext'
import { useSingleFlight } from './state/useSingleFlight'

/** 화면 전환은 상태 값으로 처리 (app-shell design 결정 2: 라우터 없음) */
type Screen = 'splash' | 'conditions' | 'address' | 'diagnosis'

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

function Flow({ screen, setScreen }: { screen: Screen; setScreen: (s: Screen) => void }) {
  const { draft, setDraft, failNext } = useDemo()
  const [phase, setPhase] = useState<DiagnosisPhase>({ kind: 'loading', step: 0 })
  // 이전 진단의 늦은 응답이 새 화면을 덮지 않도록 실행 번호로 구분
  const runId = useRef(0)

  const startDiagnosis = useCallback(async () => {
    if (!draft.addressId) return
    const id = ++runId.current
    setScreen('diagnosis')
    setPhase({ kind: 'loading', step: 0 })
    try {
      const result = await diagnose(draft.addressId, {
        forceAiFailure: failNext,
        onStep: (step) => {
          if (id === runId.current) setPhase({ kind: 'loading', step })
        },
      })
      if (id === runId.current) setPhase({ kind: 'done', result })
    } catch (e) {
      if (id !== runId.current) return
      setPhase({
        kind: 'error',
        message: e instanceof DiagnoseError ? e.message : '연결이 끊겼어요. 입력하신 조건은 그대로 남아 있어요.',
      })
    }
  }, [draft.addressId, failNext, setScreen])

  const [run, pending] = useSingleFlight(startDiagnosis)

  switch (screen) {
    case 'splash':
      return <SplashScreen onStart={() => setScreen('conditions')} />
    case 'conditions':
      return <ConditionScreen onBack={() => setScreen('splash')} onNext={() => setScreen('address')} />
    case 'address':
      return <AddressScreen onBack={() => setScreen('conditions')} onStart={() => void run()} starting={pending} />
    case 'diagnosis':
      return (
        <DiagnosisScreen
          phase={phase}
          addressId={draft.addressId}
          onRetry={() => void run()}
          retrying={pending}
          onAnotherAddress={() => {
            runId.current++
            setDraft({ addressId: null })
            setScreen('address')
          }}
        />
      )
  }
}
