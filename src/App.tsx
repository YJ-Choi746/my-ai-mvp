import { useCallback, useEffect, useRef, useState } from 'react'
import { DemoPanel } from './components/DemoPanel'
import { getAddress } from './mocks/addresses'
import { DiagnoseError, diagnose } from './mocks/diagnose'
import { submitQuestion } from './mocks/question'
import type { DiagnosisResult } from './mocks/types'
import { WAITLIST_EVENT, type SentQuestion } from './question/rules'
import { AddressScreen } from './screens/AddressScreen'
import { ConditionScreen } from './screens/ConditionScreen'
import { ERROR_TEXT, ErrorScreen } from './screens/ErrorScreen'
import { LoadingScreen } from './screens/LoadingScreen'
import { QuestionScreen, type QuestionEntry } from './screens/QuestionScreen'
import { SentScreen } from './screens/SentScreen'
import { ReportScreen } from './screens/ReportScreen'
import { SplashScreen } from './screens/SplashScreen'
import { DemoProvider, useDemo } from './state/DemoContext'
import { trackEvent } from './state/events'
import { QuestionProvider, useQuestion } from './state/QuestionContext'
import { useSingleFlight } from './state/useSingleFlight'

/** 화면 전환은 상태 값으로 처리 (app-shell design 결정 2: 라우터 없음) */
type Screen = 'splash' | 'conditions' | 'address' | 'diagnosis'

/** 리포트 위에 열리는 질문 흐름 (unknowns-and-question) */
type ReportView = { kind: 'report' } | { kind: 'ask'; entry: QuestionEntry } | { kind: 'sent'; already: boolean }

type Phase =
  | { kind: 'loading'; step: number }
  /** 진단 끝. opened 가 false 면 로딩 화면에서 모든 단계 ✓ + [리포트 보기] 활성 */
  | { kind: 'done'; result: DiagnosisResult; opened: boolean }
  | { kind: 'error'; message: string }

/** 이 시간 안에 끝나지 않으면 시간 초과 오류 */
export const DIAGNOSIS_TIMEOUT_MS = 15_000

export default function App() {
  const [screen, setScreen] = useState<Screen>('splash')
  // [예시 데이터 채우기] 를 누르면 바로 진단을 시작할 수 있는 주소 화면으로 이동
  const onSampleFilled = useCallback(() => setScreen('address'), [])

  return (
    <DemoProvider onSampleFilled={onSampleFilled}>
      <QuestionProvider>
        <div className={`app app--${screen}`}>
          <Flow screen={screen} setScreen={setScreen} />
          <DemoPanel />
        </div>
      </QuestionProvider>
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
  const question = useQuestion()
  const [phase, setPhase] = useState<Phase>({ kind: 'loading', step: 0 })
  const [view, setView] = useState<ReportView>({ kind: 'report' })

  // 화면이 바뀌면 맨 위부터 보이게
  useEffect(() => {
    document.documentElement.scrollTop = 0
    // PC 에서는 아이폰 14 틀(.app) 안에서 스크롤하므로 틀도 맨 위로
    const frame = document.querySelector('.app')
    if (frame) frame.scrollTop = 0
  }, [screen, view.kind])
  // 이전 진단의 늦은 응답이 새 화면을 덮지 않도록 실행 번호로 구분
  const runId = useRef(0)
  // [취소] — 기다리던 진단을 바로 끝내 중복 실행 잠금을 푼다
  const cancelRef = useRef<(() => void) | null>(null)

  const startDiagnosis = useCallback(async () => {
    if (!draft.addressId) return
    const id = ++runId.current
    // 새 진단 = 새 무료 질문 1개
    question.reset()
    setView({ kind: 'report' })
    setScreen('diagnosis')
    setPhase({ kind: 'loading', step: 0 })
    const cancelled = new Promise<never>((_, reject) => {
      cancelRef.current = () => reject(new Error('cancelled'))
    })
    try {
      const result = await Promise.race([
        withTimeout(
          diagnose(draft.addressId, {
            forceAiFailure: failNext,
            onStep: (step) => {
              if (id === runId.current) setPhase({ kind: 'loading', step })
            },
          }),
          DIAGNOSIS_TIMEOUT_MS,
        ),
        cancelled,
      ])
      if (id === runId.current) setPhase({ kind: 'done', result, opened: false })
    } catch (e) {
      if (id === runId.current) setPhase({ kind: 'error', message: errorMessage(e) })
    } finally {
      cancelRef.current = null
    }
  }, [draft.addressId, failNext, setScreen, question.reset])

  const [run, pending] = useSingleFlight(startDiagnosis)

  const openReport = useCallback(
    () => setPhase((p) => (p.kind === 'done' ? { ...p, opened: true } : p)),
    [],
  )

  // 진단이 끝나도 자동으로 넘기지 않는다 — 사용자가 [리포트 보기] 를 눌러야 열림

  const ask = (entry: QuestionEntry) => {
    // 진단 1건당 무료 질문 1개
    setView(question.sent ? { kind: 'sent', already: true } : { kind: 'ask', entry })
  }

  const sendQuestion = async (q: SentQuestion) => {
    const accepted = await submitQuestion(q, { fail: failNext })
    question.setSent(accepted)
    setView({ kind: 'sent', already: false })
  }

  const waitlist = () => {
    if (question.waitlisted || !question.sent) return
    trackEvent(WAITLIST_EVENT, { questionType: question.sent.type })
    question.setWaitlisted()
  }

  // 분석 중 [취소]: 결과를 버리고 주소 화면으로 (조건·주소는 그대로)
  const cancelDiagnosis = () => {
    runId.current++
    cancelRef.current?.()
    setScreen('address')
  }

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
        const backToReport = () => setView({ kind: 'report' })
        if (view.kind === 'ask') {
          return <QuestionScreen entry={view.entry} onClose={backToReport} onSubmit={sendQuestion} />
        }
        if (view.kind === 'sent' && question.sent) {
          return (
            <SentScreen
              sent={question.sent}
              already={view.already}
              result={phase.result}
              answerArrived={question.answerArrived}
              waitlisted={question.waitlisted}
              onWaitlist={waitlist}
              onClose={backToReport}
            />
          )
        }
        return (
          <ReportScreen
            result={phase.result}
            address={address}
            buildingType={draft.buildingType}
            dealType={draft.dealType}
            onRegenerate={() => void run()}
            regenerating={pending}
            onAnotherAddress={anotherAddress}
            onAsk={ask}
          />
        )
      }
      return (
        <LoadingScreen
          current={phase.kind === 'loading' ? phase.step : 0}
          done={phase.kind === 'done'}
          onOpenReport={openReport}
          onCancel={cancelDiagnosis}
        />
      )
    }
  }
}
