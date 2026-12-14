import { useCallback, useEffect, useRef, useState } from 'react'
import { BottomNav, NAV_SOON, type NavTab } from './components/BottomNav'
import { DemoPanel } from './components/DemoPanel'
import { getAddress } from './mocks/addresses'
import { DiagnoseError, diagnose } from './mocks/diagnose'
import { sendResultNotification } from './mocks/notify'
import { submitQuestion } from './mocks/question'
import type { DiagnosisResult } from './mocks/types'
import { buildNotifyMessage, type NotifyRecord } from './notify/rules'
import { WAITLIST_EVENT, type SentQuestion } from './question/rules'
import { AddressScreen } from './screens/AddressScreen'
import { AuthModal } from './screens/AuthModal'
import { BookingScreen, ConfirmedScreen, ExpertDetailScreen, PaymentScreen, type Booking } from './screens/ConsultScreens'
import { getExpert, payMock } from './mocks/experts'
import { buildReportView } from './report/view'
import { ConditionScreen } from './screens/ConditionScreen'
import { ERROR_TEXT, ErrorScreen } from './screens/ErrorScreen'
import { ExploreScreen } from './screens/ExploreScreen'
import { ExpertsScreen } from './screens/ExpertsScreen'
import { LoadingScreen } from './screens/LoadingScreen'
import { NotifyResultScreen } from './screens/NotifyResultScreen'
import { NotifyScreen } from './screens/NotifyScreen'
import { QuestionScreen, type QuestionEntry } from './screens/QuestionScreen'
import { SentScreen } from './screens/SentScreen'
import { ReportScreen } from './screens/ReportScreen'
import { SaveSheet } from './screens/SaveSheet'
import { ListingModal } from './screens/ListingModal'
import { ConsultTypeScreen } from './screens/ConsultTypeScreen'
import type { QuestionType } from './mocks/types'
import { LISTINGS, suggestListings } from './mocks/listings'
import { SettingsScreen } from './screens/SettingsScreen'
import { SplashScreen } from './screens/SplashScreen'
import { DemoProvider, useDemo } from './state/DemoContext'
import { trackEvent } from './state/events'
import { QuestionProvider, useQuestion } from './state/QuestionContext'
import { useSingleFlight } from './state/useSingleFlight'
import { TOAST_MS } from './report/view'

/** 화면 전환은 상태 값으로 처리 (app-shell design 결정 2: 라우터 없음) */
type Screen =
  | 'splash'
  | 'conditions'
  | 'address'
  | 'diagnosis'
  | 'explore'
  | 'experts'
  | 'settings'
  /** 전문가 상담 여정 (Figma D1-3-2 ~ D1-3-5) */
  | 'expertDetail'
  | 'booking'
  | 'payment'
  | 'booked'
  /** 리포트 '이 진단이 모르는 것' → 상담 분야 고르기 */
  | 'consultType'


/** 리포트 위에 열리는 질문 흐름 (unknowns-and-question) */
type ReportView =
  | { kind: 'report' }
  | { kind: 'ask'; entry: QuestionEntry }
  | { kind: 'sent'; already: boolean }
  /** 결과 알림톡 신청 / 발송 결과·알림함 (result-notification) */
  | { kind: 'notify' }
  | { kind: 'notified' }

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
          <DemoPanel />
          {/* 로그인 같은 작은 창이 아이폰 틀 안을 덮도록 맨 위에 둔다 */}
          <div id="modal-root" className="modal-layer" />
          <Flow screen={screen} setScreen={setScreen} />
        </div>
      </QuestionProvider>
    </DemoProvider>
  )
}

function errorMessage(e: unknown): string {
  if (e instanceof DiagnoseError) {
    if (e.code in ERROR_TEXT) return ERROR_TEXT[e.code as keyof typeof ERROR_TEXT]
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
  const { draft, setDraft, failNext, loadFail, setLoadFail } = useDemo()
  const question = useQuestion()
  const [phase, setPhase] = useState<Phase>({ kind: 'loading', step: 0 })
  const [view, setView] = useState<ReportView>({ kind: 'report' })
  // 결과 알림톡 상태 (메모리에만, 가린 번호만 보관). 새 진단이면 초기화
  const [notify, setNotify] = useState<NotifyRecord | null>(null)
  // 내 계정 (시연용: 이메일만 메모리에, 비밀번호는 저장하지 않음) · 저장한 매물
  const [account, setAccount] = useState<{ email: string } | null>(null)
  const [savedIds, setSavedIds] = useState<string[]>([])
  const [authOpen, setAuthOpen] = useState<null | 'save' | 'plain'>(null)
  const [saveSheet, setSaveSheet] = useState(false)
  // 데이터 부족 리포트의 추천 매물 상세
  const [listingId, setListingId] = useState<string | null>(null)
  // 전문가 상담 여정 (메모리에만)
  const [expertId, setExpertId] = useState<string | null>(null)
  const [booking, setBooking] = useState<Booking | null>(null)
  const [bookings, setBookings] = useState<Booking[]>([])
  // 리포트 미확인 항목에서 들어오면 예약의 "추가 질문" 에 미리 채움
  const [consultTopic, setConsultTopic] = useState('')
  // 예약 화면의 [이전]: 분야 고르기에서 왔으면 그리로
  const [bookingFrom, setBookingFrom] = useState<'detail' | 'type'>('detail')
  // 메뉴바 위 짧은 안내 (2초)
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null)
  const showToast = useCallback((text: string) => setToast({ id: Date.now(), text }), [])
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(t)
  }, [toast])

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
    setNotify(null)
    setView({ kind: 'report' })
    setScreen('diagnosis')
    setPhase({ kind: 'loading', step: 0 })
    // [진단 로딩 실패 체험]: 다음 1번만 그 이유로 실패
    const planned = loadFail
    if (planned) setLoadFail(null)
    const cancelled = new Promise<never>((_, reject) => {
      cancelRef.current = () => reject(new Error('cancelled'))
    })
    try {
      const result = await Promise.race([
        withTimeout(
          (planned
            ? new Promise<never>((_, reject) =>
                setTimeout(() => reject(new DiagnoseError(planned, ERROR_TEXT[planned])), 1200),
              )
            : Promise.resolve()
          ).then(() => diagnose(draft.addressId!, {
            forceAiFailure: failNext,
            onStep: (step) => {
              if (id === runId.current) setPhase({ kind: 'loading', step })
            },
          })),
          DIAGNOSIS_TIMEOUT_MS,
        ),
        cancelled,
      ])
      if (id === runId.current) setPhase({ kind: 'done', result, opened: false })
    } catch (e) {
      if (id === runId.current) {
        const message = errorMessage(e)
        setPhase({ kind: 'error', message })
        // 진단서 로딩 실패는 토스트로도 알림
        if (!(e instanceof Error && e.message === 'cancelled')) showToast(message)
      }
    } finally {
      cancelRef.current = null
    }
  }, [draft.addressId, failNext, loadFail, setLoadFail, setScreen, question.reset, showToast])

  const [run, pending] = useSingleFlight(startDiagnosis)

  const openReport = useCallback(() => setPhase((p) => (p.kind === 'done' ? { ...p, opened: true } : p)), [])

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

  // 결과 알림톡: 보내고, 실패하면 사이트 알림함에 저장 (SCRUM-71)
  const deliver = useCallback(
    async (maskedPhone: string, marketing: boolean) => {
      if (phase.kind !== 'done' || !draft.addressId) return
      const address = getAddress(draft.addressId)
      if (!address) return
      const message = buildNotifyMessage(phase.result, address, draft.buildingType)
      let status: NotifyRecord['status'] = 'sent'
      try {
        await sendResultNotification({ maskedPhone, message }, { fail: failNext })
      } catch {
        status = 'inbox'
      }
      setNotify({ maskedPhone, marketing, message, status, at: Date.now() })
      setView({ kind: 'notified' })
    },
    [phase, draft.addressId, draft.buildingType, failNext],
  )
  const resendNotify = useCallback(async () => {
    if (notify) await deliver(notify.maskedPhone, notify.marketing)
  }, [notify, deliver])
  const [resend, resending] = useSingleFlight(resendNotify)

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

  const hasReport = phase.kind === 'done' && phase.opened
  const saved = !!draft.addressId && savedIds.includes(draft.addressId)
  const goMine = () => {
    if (hasReport) {
      setView({ kind: 'report' })
      setScreen('diagnosis')
    } else setScreen('address')
  }
  const saveProperty = () => {
    if (!draft.addressId) return
    if (!account) return setAuthOpen('save')
    setSavedIds((ids) => (ids.includes(draft.addressId!) ? ids : [...ids, draft.addressId!]))
    showToast('내 계정에 매물을 저장했어요')
  }
  const onLoggedIn = (email: string, opts: { signedUp: boolean; notify?: boolean }) => {
    const intent = authOpen
    setAccount({ email })
    setAuthOpen(null)
    if (intent === 'save' && draft.addressId) {
      setSavedIds((ids) => (ids.includes(draft.addressId!) ? ids : [...ids, draft.addressId!]))
      showToast(opts.signedUp ? '가입하고 매물을 저장했어요' : '로그인하고 매물을 저장했어요')
    } else showToast(opts.signedUp ? '회원가입을 마쳤어요' : '로그인했어요')
    // 가입 때 "카카오톡으로도 받기: 예" → 번호 입력 화면으로 (아직 안 보냈을 때)
    if (opts.signedUp && opts.notify && !notify && hasReport) setView({ kind: 'notify' })
  }

  // [결과 저장하기] 아래 표시: 무엇으로 남겼는지
  const savedParts = [notify ? (notify.status === 'sent' ? '카카오톡' : '알림함') : null, saved ? '계정' : null].filter(
    Boolean,
  )
  const savedLabel = savedParts.length ? `저장됨 · ${savedParts.join('·')}` : null

  // 하단 메뉴바: 탭 첫 화면·주소 화면·리포트 본문에서만 (진행 중인 흐름·입력 화면에서는 숨김)
  const navTab: NavTab | null =
    screen === 'explore'
      ? 'explore'
      : screen === 'experts' || screen === 'expertDetail' || screen === 'booking' || screen === 'consultType'
        ? 'experts'
        : screen === 'settings'
          ? 'settings'
          : screen === 'address' || (screen === 'diagnosis' && hasReport && view.kind === 'report')
            ? 'mine'
            : null
  const selectTab = (t: NavTab) => {
    if (t === 'mine') goMine()
    else setScreen(t)
  }

  return (
    <>
      {renderScreen()}
      {navTab && <BottomNav active={navTab} onSelect={selectTab} toast={toast} />}
      {!navTab && toast && (
        <div key={toast.id} className="float-toast" role="status">
          <p className="toast">{toast.text}</p>
        </div>
      )}
      {listingId && LISTINGS.some((a) => a.id === listingId) && (
        <ListingModal
          address={LISTINGS.find((a) => a.id === listingId)!}
          onClose={() => setListingId(null)}
          onDiagnose={() => {
            setDraft({ addressId: listingId })
            setListingId(null)
            setScreen('address')
          }}
        />
      )}
      {saveSheet && (
        <SaveSheet
          kakao={notify ? { status: notify.status, maskedPhone: notify.maskedPhone } : null}
          accountSaved={saved}
          onClose={() => setSaveSheet(false)}
          onKakao={() => {
            setSaveSheet(false)
            setView({ kind: notify ? 'notified' : 'notify' })
          }}
          onAccount={() => {
            setSaveSheet(false)
            if (saved) showToast('이미 내 계정에 저장한 매물이에요')
            else saveProperty()
          }}
        />
      )}
      {authOpen && <AuthModal failNext={failNext} onClose={() => setAuthOpen(null)} onLoggedIn={onLoggedIn} />}
    </>
  )

  function renderScreen() {
    switch (screen) {
      case 'explore':
        return (
          <ExploreScreen
            onSearch={() => setScreen('address')}
            onPick={(addressId) => {
              setDraft({ addressId })
              setScreen('address')
            }}
          />
        )
      case 'experts':
        return (
          <ExpertsScreen
            onOpen={(id) => {
              setExpertId(id)
              setScreen('expertDetail')
            }}
          />
        )
      case 'consultType': {
        const unknowns = phase.kind === 'done' ? phase.result.unknowns : []
        return (
          <ConsultTypeScreen
            unknowns={unknowns}
            onBack={() => setScreen('diagnosis')}
            onNext={(type: QuestionType) => {
              const related = unknowns.filter((u) => u.suggestedType === type).map((u) => u.label)
              setConsultTopic(
                `[${type}] ${related.length ? `${related.join(', ')}에 대해 ` : ''}상담받고 싶어요.`,
              )
              // 분야에 맞는 전문가 (시연용 매칭)
              setExpertId(type === '세금·법률' ? 'E2' : 'E1')
              setBookingFrom('type')
              setScreen('booking')
            }}
          />
        )
      }
      case 'expertDetail':
      case 'booking':
      case 'payment':
      case 'booked': {
        const expert = expertId ? getExpert(expertId) : undefined
        if (!expert) return <ExpertsScreen onOpen={(id) => (setExpertId(id), setScreen('expertDetail'))} />
        const addr = draft.addressId ? getAddress(draft.addressId) : undefined
        const propertyLabel =
          hasReport && addr ? `${addr.buildingName} · ${draft.dealType ?? '매매'}` : '예시 매물 · 전세 3억 원'
        const questions = phase.kind === 'done' && hasReport ? buildReportView(phase.result).questions : []
        if (screen === 'expertDetail')
          return (
            <ExpertDetailScreen
              expert={expert}
              onBack={() => setScreen('experts')}
              onBook={() => {
                setBookingFrom('detail')
                setScreen('booking')
              }}
            />
          )
        if (screen === 'booking' || !booking)
          return (
            <BookingScreen
              expert={expert}
              propertyLabel={propertyLabel}
              questions={questions}
              initialExtra={consultTopic}
              onBack={() => setScreen(bookingFrom === 'type' ? 'consultType' : 'expertDetail')}
              onSoon={() => showToast(NAV_SOON)}
              onNext={(b) => {
                setBooking(b)
                setScreen('payment')
              }}
            />
          )
        if (screen === 'payment')
          return (
            <PaymentScreen
              expert={expert}
              booking={booking}
              propertyLabel={propertyLabel}
              questionCount={questions.length}
              onBack={() => setScreen('booking')}
              onPay={async () => {
                await payMock({ fail: failNext })
                setBookings((bs) => [...bs, booking])
                setScreen('booked')
              }}
            />
          )
        return (
          <ConfirmedScreen
            expert={expert}
            booking={booking}
            propertyLabel={propertyLabel}
            onBack={() => setScreen('experts')}
            onCalendar={() => showToast(NAV_SOON)}
            onHistory={() => setScreen('settings')}
          />
        )
      }
      case 'settings':
        return (
          <SettingsScreen
            account={account}
            bookings={bookings.map((b) => `${b.dateLong} ${b.time} · ${getExpert(b.expertId)?.name ?? ''} · 결제 완료`)}
            onLogin={() => setAuthOpen('plain')}
            onLogout={() => {
              setAccount(null)
              setSavedIds([])
              showToast('로그아웃했어요')
            }}
            onSoon={() => showToast(NAV_SOON)}
          />
        )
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
          if (view.kind === 'notify') {
            return (
              <NotifyScreen
                addressLabel={`${address.road} (${address.buildingName})`}
                onClose={backToReport}
                onSubmit={deliver}
              />
            )
          }
          if (view.kind === 'notified' && notify) {
            return (
              <NotifyResultScreen
                record={notify}
                onResend={() => void resend()}
                resending={resending}
                onClose={backToReport}
              />
            )
          }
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
              savedLabel={savedLabel}
              onSaveResult={() => setSaveSheet(true)}
              suggestions={draft.addressId ? suggestListings(draft.addressId) : []}
              onOpenListing={setListingId}
              onConsultPick={() => setScreen('consultType')}
              onConsult={(topic) => {
                setConsultTopic(topic ? `${topic}에 대해 상담받고 싶어요.` : '')
                setScreen('experts')
              }}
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
}
