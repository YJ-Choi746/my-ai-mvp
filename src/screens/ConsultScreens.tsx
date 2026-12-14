import { useEffect, useState, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { SheetScreen } from '../components/Layout'
import { ActionButton } from '../components/States'
import { PLANS, bookingDates, formatWon, getPlan, type Expert, type PlanId } from '../mocks/experts'

/**
 * 전문가 상담 여정 (Figma D1-3-2 전문가 상세 → D1-3-3 상담 예약 → D1-3-4 결제 확인 → D1-3-5 상담 확정)
 * 시연판: 결제는 Mock 이며 카드 번호 같은 결제 정보를 받지 않고 실제로 청구하지 않는다.
 */

export interface Booking {
  expertId: string
  dateLong: string
  time: string
  extra: string
  plan: PlanId
}

const PERSON = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <circle cx="12" cy="8" r="3.5" />
    <path d="M5 20c.6-3.8 3.4-5.8 7-5.8s6.4 2 7 5.8" />
  </svg>
)
const CALENDAR = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <rect x="4" y="5.5" width="16" height="14" rx="2" />
    <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
  </svg>
)
const BUILDING = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <rect x="6" y="3" width="12" height="18" rx="1" />
    <path d="M9.5 7h1M13.5 7h1M9.5 10.5h1M13.5 10.5h1M9.5 14h1M13.5 14h1M11 21v-3h2v3" />
  </svg>
)
const DOC = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M7 3h7l4 4v14H7z" />
    <path d="M14 3v4h4M9.5 12h5M9.5 15.5h5" />
  </svg>
)
const BELL = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <path d="M6 16V11a6 6 0 0 1 12 0v5l1.5 2h-15zM10 20.5h4" />
  </svg>
)
const CHAT = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 4.5c-4.7 0-8.5 2.9-8.5 6.6 0 2.4 1.6 4.4 4 5.6l-.9 3.3 3.8-2.4c.5.1 1 .1 1.6.1 4.7 0 8.5-2.9 8.5-6.6S16.7 4.5 12 4.5Z" />
  </svg>
)
const CARD = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true">
    <rect x="3" y="6" width="18" height="13" rx="2" />
    <path d="M3 10.5h18M7 15h4" />
  </svg>
)

/** 아이콘 + 두 줄 글 (Figma 의 행 구성) */
function InfoRow({ icon, title, sub }: { icon: ReactNode; title: string; sub: string }) {
  return (
    <div className="info-row">
      <span className="info-row__icon">{icon}</span>
      <span className="info-row__text">
        <strong>{title}</strong>
        <span>{sub}</span>
      </span>
    </div>
  )
}

/* ── D1-3-2 전문가 상세 ── */
export function ExpertDetailScreen({ expert, onBack, onBook }: { expert: Expert; onBack: () => void; onBook: () => void }) {
  return (
    <SheetScreen title="전문가 상세" onBack={onBack} footer={<ActionButton onClick={onBook}>상담 예약하기</ActionButton>}>
      <section className="card card--group consult-card" aria-label="전문가 소개">
        <InfoRow icon={PERSON} title={expert.name} sub={expert.detailSub} />
        <span className="consult-tag">{expert.badge}</span>
        <p className="consult-quote">{expert.intro}</p>
      </section>
      <dl className="consult-stats" aria-label="거래 및 상담 이력">
        <div>
          <dd>{expert.cases}</dd>
          <dt>상담 이력 · 예시</dt>
        </div>
        <div>
          <dd>{expert.rating}</dd>
          <dt>후기 평점 · 예시</dt>
        </div>
        <div>
          <dd>{expert.region}</dd>
          <dt>지역 거래 · 예시</dt>
        </div>
      </dl>
      <section aria-labelledby="consult-topics">
        <h2 id="consult-topics" className="report__h2">
          상담에서 다룰 내용
        </h2>
        <ul className="consult-topics">
          {expert.topics.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="consult-price">
        <h2 id="consult-price" className="consult-sub">
          상담 금액
        </h2>
        <ul className="consult-prices">
          {PLANS.map((p) => (
            <li key={p.id}>
              <span>{p.label}</span>
              <strong>{formatWon(p.price)}</strong>
            </li>
          ))}
        </ul>
      </section>
      <h2 className="consult-sub">고객 후기</h2>
      <figure className="card consult-review">
        <blockquote>{expert.review.quote}</blockquote>
        <figcaption>{expert.review.who}</figcaption>
      </figure>
    </SheetScreen>
  )
}

/* ── D1-3-3 상담 예약 ── */
export function BookingScreen({
  expert,
  propertyLabel,
  questions,
  initialExtra = '',
  onBack,
  onSoon,
  onNext,
}: {
  expert: Expert
  propertyLabel: string
  /** 진단 리포트의 상담 질문 (없으면 빈 배열) */
  questions: string[]
  /** 리포트 미확인 항목에서 들어오면 미리 채우는 추가 질문 */
  initialExtra?: string
  onBack: () => void
  onSoon: () => void
  onNext: (b: Booking) => void
}) {
  const dates = bookingDates()
  const [date, setDate] = useState(dates[0].key)
  const [time, setTime] = useState<string>(getPlan('package').times[0])
  const [extra, setExtra] = useState(initialExtra)
  const [plan, setPlan] = useState<PlanId>('package')
  // 상담 종류마다 시간 단위가 다르다 (간단 질문 15분, 패키지 첫 상담 1시간)
  const pickPlan = (id: PlanId) => {
    setPlan(id)
    setTime(getPlan(id).times[0])
  }
  const picked = dates.find((d) => d.key === date) ?? dates[0]

  return (
    <SheetScreen
      title="상담 예약"
      onBack={onBack}
      footer={
        <>
          <p className="consult-note">
            선택한 일정 · {picked.long} {time}
            <br />
            결제가 완료되면 예약이 확정돼요.
          </p>
          <ActionButton onClick={() => onNext({ expertId: expert.id, dateLong: picked.long, time, extra: extra.trim(), plan })}>
            상담 예약하기
          </ActionButton>
        </>
      }
    >
      <InfoRow icon={PERSON} title={expert.name} sub={propertyLabel} />

      <fieldset className="field">
        <legend className="field__label">상담 종류</legend>
        {PLANS.map((p) => (
          <label key={p.id} className={`pay-method${plan === p.id ? ' is-on' : ''}`}>
            <input type="radio" name="plan" checked={plan === p.id} onChange={() => pickPlan(p.id)} />
            <span className="info-row__text plan-row">
              <strong>
                {p.label} <span className="plan-row__price">{formatWon(p.price)}</span>
              </strong>
              <span>{p.desc}</span>
            </span>
          </label>
        ))}
      </fieldset>

      <fieldset className="field">
        <legend className="field__label">상담 날짜</legend>
        <div className="slot-row">
          {dates.map((d) => (
            <button key={d.key} type="button" className="slot" aria-pressed={d.key === date} onClick={() => setDate(d.key)}>
              {d.short}
            </button>
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend className="field__label">예약 가능 시간</legend>
        <div className="slot-row">
          {getPlan(plan).times.map((t) => (
            <button key={t} type="button" className="slot" aria-pressed={t === time} onClick={() => setTime(t)}>
              {t}
            </button>
          ))}
        </div>
      </fieldset>

      {plan === 'package' && (
        <p className="consult-note">첫 상담 1시간 + 추가 상담 가능 · 추가 상담 일정은 첫 상담 때 전문가와 정해요.</p>
      )}

      <section className="card consult-card consult-card--pale" aria-label="첨부 질문지">
        {questions.length > 0 ? (
          <>
            <InfoRow icon={DOC} title="진단 질문지 첨부됨" sub={`진단 리포트의 질문 ${questions.length}개를 전달해요.`} />
            <ol className="consult-questions">
              {questions.map((q) => (
                <li key={q}>{q}</li>
              ))}
            </ol>
          </>
        ) : (
          <InfoRow icon={DOC} title="첨부할 진단 질문지가 없어요" sub="진단을 받으면 상담 질문 3개를 함께 전달해요." />
        )}
        <button type="button" className="btn btn--secondary" onClick={onSoon}>
          질문지 수정 · 자료 추가
        </button>
      </section>

      <label className="field">
        <span className="visually-hidden">추가 질문</span>
        <textarea
          className="textarea consult-extra"
          rows={2}
          maxLength={500}
          placeholder="추가로 궁금한 내용을 적어주세요. (선택)"
          value={extra}
          onChange={(e) => setExtra(e.target.value)}
        />
      </label>
    </SheetScreen>
  )
}

/* ── D1-3-4 결제 확인 (Mock) ── */
export const PAY_FAIL = '결제를 마치지 못했어요. 결제 수단을 확인하고 다시 시도해 주세요.'
export const REFUND_POLICY = '상담 24시간 전까지 취소하면 전액 환불, 그 뒤에는 50% 환불돼요. (시연용 예시 기준)'

export function PaymentScreen({
  expert,
  booking,
  propertyLabel,
  questionCount,
  onBack,
  onPay,
}: {
  expert: Expert
  booking: Booking
  propertyLabel: string
  questionCount: number
  onBack: () => void
  /** 결제 Mock. 실패하면 throw */
  onPay: (method: 'card' | 'kakaopay') => Promise<void>
}) {
  const plan = getPlan(booking.plan)
  const [method, setMethod] = useState<'card' | 'kakaopay'>('card')
  const [agreeInfo, setAgreeInfo] = useState(false)
  const [agreeRefund, setAgreeRefund] = useState(false)
  const [showRefund, setShowRefund] = useState(false)
  const [paying, setPaying] = useState(false)
  const [failed, setFailed] = useState(false)

  const pay = async () => {
    if (paying) return
    setPaying(true)
    setFailed(false)
    try {
      await onPay(method)
    } catch {
      setFailed(true)
      setPaying(false)
    }
  }

  return (
    <SheetScreen
      title="결제 확인"
      onBack={onBack}
      footer={
        <ActionButton disabled={!agreeInfo || !agreeRefund} pending={paying} pendingLabel="결제하는 중" onClick={() => void pay()}>
          {formatWon(plan.price)} 결제하기
        </ActionButton>
      }
    >
      <section className="card card--group consult-card" aria-label="예약 요약">
        <InfoRow icon={CALENDAR} title={`${booking.dateLong} ${booking.time}`} sub={`${expert.name} · 예시 일정`} />
        <InfoRow
          icon={BUILDING}
          title={propertyLabel}
          sub={questionCount > 0 ? `진단 리포트 및 질문지 ${questionCount}개 첨부` : '진단 리포트 없음'}
        />
      </section>

      <section className="card card--group consult-card" aria-label="결제 금액">
        <div className="consult-total">
          <span>최종 결제 금액</span>
          <strong>{formatWon(plan.price)}</strong>
        </div>
        <p className="consult-text">전문가 상담 · {plan.label}</p>
      </section>

      <fieldset className="field">
        <legend className="field__label">결제 수단</legend>
        <label className={`pay-method${method === 'card' ? ' is-on' : ''}`}>
          <input type="radio" name="pay-method" checked={method === 'card'} onChange={() => setMethod('card')} />
          <InfoRow icon={CARD} title="신용·체크카드" sub="결제창에서 카드를 선택해 주세요" />
        </label>
        <label className={`pay-method${method === 'kakaopay' ? ' is-on' : ''}`}>
          <input type="radio" name="pay-method" checked={method === 'kakaopay'} onChange={() => setMethod('kakaopay')} />
          <InfoRow icon={CHAT} title="카카오페이" sub="다른 결제 수단 선택" />
        </label>
      </fieldset>

      <div className="card card--group consult-agree">
        <label>
          <input type="checkbox" checked={agreeInfo} onChange={(e) => setAgreeInfo(e.target.checked)} />
          예약 내용과 결제 금액을 확인했어요. (필수)
        </label>
        <div className="consult-agree__row">
          <label>
            <input type="checkbox" checked={agreeRefund} onChange={(e) => setAgreeRefund(e.target.checked)} />
            취소·환불 기준에 동의해요. (필수)
          </label>
          <button
            type="button"
            className="link-btn"
            aria-expanded={showRefund}
            aria-controls="refund-policy"
            onClick={() => setShowRefund((v) => !v)}
          >
            {showRefund ? '닫기' : '보기'}
          </button>
        </div>
        {showRefund && (
          <p id="refund-policy" className="consult-text">
            {REFUND_POLICY}
          </p>
        )}
      </div>

      {failed && (
        <p className="error-text" role="alert">
          <span aria-hidden="true">⚠</span>
          <span>{PAY_FAIL}</span>
        </p>
      )}
      <p className="consult-note">
        결제 완료 시 상담 예약이 확정돼요. 취소·환불 기준은 결제 전 확인해 주세요.
        <br />
        시연용 결제예요. 카드 정보를 받지 않고 실제로 청구되지 않아요.
      </p>
    </SheetScreen>
  )
}

/* ── D1-3-5 상담 확정 (+ 축하 효과 자동 재생) ── */
const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  // 위쪽 가운데에서 출발해 좌우로 퍼지며 떨어진다
  dx: ((i * 61) % 340) - 170,
  delay: (i % 7) * 0.08,
  dur: 1.1 + ((i * 13) % 6) / 10,
  rot: (i * 47) % 360,
  tone: i % 3,
}))

/** 축하 효과: 휴대폰 화면(#modal-root 층) 안에서만 터진다 */
function Confetti() {
  const root = document.getElementById('modal-root')
  const bits = (
    <div className="confetti" aria-hidden="true">
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          className={`confetti__bit confetti__bit--${c.tone}`}
          style={
            {
              '--dx': `${c.dx}px`,
              animationDelay: `${c.delay}s`,
              animationDuration: `${c.dur}s`,
              '--r': `${c.rot}deg`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
  return root ? createPortal(bits, root) : bits
}

export function ConfirmedScreen({
  expert,
  booking,
  propertyLabel,
  onBack,
  onCalendar,
  onHistory,
}: {
  expert: Expert
  booking: Booking
  propertyLabel: string
  onBack: () => void
  onCalendar: () => void
  onHistory: () => void
}) {
  const [party, setParty] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setParty(false), 2200)
    return () => clearTimeout(t)
  }, [])

  return (
    <SheetScreen title="상담 확정" onBack={onBack} footer={<ActionButton onClick={onHistory}>예약 내역 보기</ActionButton>}>
      {party && <Confetti />}
      <span className="modal__check consult-check" aria-hidden="true">
        <svg width="28" height="28" viewBox="0 0 24 24">
          <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <h2 className="consult-done" role="status">
        상담 예약이 확정되었어요
      </h2>
      <p className="consult-text">예약한 시간에 맞춰 상담을 준비해 주세요.</p>

      <section className="card card--group consult-card" aria-label="확정된 상담 정보">
        <InfoRow icon={CALENDAR} title={`${booking.dateLong} ${booking.time}`} sub={`${expert.name} · 예시 일정`} />
        <InfoRow icon={BUILDING} title={propertyLabel} sub="진단 리포트와 질문지를 전달했어요." />
        <div className="consult-total">
          <span>결제 완료 · {getPlan(booking.plan).label.split(' (')[0]}</span>
          <strong>{formatWon(getPlan(booking.plan).price)}</strong>
        </div>
      </section>

      <button type="button" className="btn btn--secondary consult-cal" onClick={onCalendar}>
        {CALENDAR}
        캘린더에 일정 추가
      </button>

      <section className="card card--group consult-card" aria-label="상담 준비 및 후속 안내">
        <InfoRow icon={DOC} title="상담 전 · 자료 준비" sub="계약서와 등기 관련 자료를 준비해 주세요" />
        <InfoRow icon={BELL} title="상담 일정 확인" sub="설정의 신청 내역에서 예약 내용을 다시 볼 수 있어요" />
        <InfoRow icon={CHAT} title="상담 후 · 팔로우업" sub="상담 내용 확인 및 추가 질문으로 이어가요" />
      </section>
    </SheetScreen>
  )
}
