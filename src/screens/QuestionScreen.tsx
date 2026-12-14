import { useCallback, useState } from 'react'
import { Notice, SheetScreen } from '../components/Layout'
import { ActionButton, ErrorState } from '../components/States'
import type { QuestionType } from '../mocks/types'
import {
  CONSENT_DETAIL,
  CONSENT_LABEL,
  MAX_QUESTION,
  PARTNER_SOON,
  PARTNER_TEXT,
  PHONE_ERROR,
  PRIVACY_HINT,
  QUESTION_TYPES,
  SEND_FAIL_TEXT,
  isValidPhone,
  maskPhone,
  normalizePhone,
  type SentQuestion,
} from '../question/rules'
import { useSingleFlight } from '../state/useSingleFlight'

export interface QuestionEntry {
  /** 미확인 항목에서 들어오면 항목 이름 */
  label: string | null
  /** 미리 골라 둘 유형 */
  type: QuestionType | null
}

type Step = 1 | 2 | 3 | 'partner'

const STEP_NAMES = { 1: '질문 유형', 2: '질문 내용', 3: '연락처' } as const

/**
 * 질문 화면 — 한 화면 안의 3단계 (design 결정 2).
 * 입력 값은 이 컴포넌트 상태에만 있고, 단계를 오가도 유지된다.
 * 연락처 원본은 밖으로 내보내지 않고 가린 번호만 넘긴다 (design 결정 3).
 */
export function QuestionScreen({
  entry,
  onClose,
  onSubmit,
}: {
  entry: QuestionEntry
  onClose: () => void
  /** 실패하면 throw */
  onSubmit: (q: SentQuestion) => Promise<void>
}) {
  const [step, setStep] = useState<Step>(1)
  const [type, setType] = useState<QuestionType | null>(entry.type)
  const [text, setText] = useState('')
  const [phone, setPhone] = useState('')
  const [phoneTouched, setPhoneTouched] = useState(false)
  const [consent, setConsent] = useState(false)
  const [showDetail, setShowDetail] = useState(false)
  const [failed, setFailed] = useState(false)

  const textOk = text.trim().length > 0 && text.length <= MAX_QUESTION
  const phoneOk = isValidPhone(phone)
  const phoneError = phoneTouched && phone.length > 0 && !phoneOk

  const send = useCallback(async () => {
    if (!type || type === '세금·법률' || !textOk || !phoneOk || !consent) return
    setFailed(false)
    try {
      await onSubmit({ type, label: entry.label, text: text.trim(), maskedPhone: maskPhone(phone) })
    } catch {
      setFailed(true)
    }
  }, [type, textOk, phoneOk, consent, onSubmit, entry.label, text, phone])
  const [run, sending] = useSingleFlight(send)

  const back = () => {
    if (step === 1) onClose()
    else if (step === 'partner') setStep(1)
    else setStep((step - 1) as Step)
  }

  const next = () => {
    if (step === 1) setStep(type === '세금·법률' ? 'partner' : 2)
    else if (step === 2) setStep(3)
  }

  const subtitle = entry.label ? `${entry.label}에 대한 질문` : '궁금한 점을 무료로 물어보세요'

  if (step === 'partner') {
    return (
      <SheetScreen
        title="전문가 안내"
        subtitle={subtitle}
        onBack={back}
        footer={
          <div className="report__actions">
            <ActionButton variant="secondary" onClick={back}>
              이전
            </ActionButton>
            <ActionButton onClick={onClose}>리포트로 돌아가기</ActionButton>
          </div>
        }
      >
        <section className="card card--group report__section" aria-labelledby="partner-title">
          <h2 id="partner-title" className="report__h2">
            세금·법률 파트너 연결
          </h2>
          <p style={{ margin: 0 }}>{PARTNER_TEXT}</p>
        </section>
        <Notice>{PARTNER_SOON}</Notice>
      </SheetScreen>
    )
  }

  return (
    <SheetScreen
      title="전문가에게 질문"
      subtitle={subtitle}
      onBack={back}
      footer={
        <div className={step === 1 ? undefined : 'report__actions'}>
          {step !== 1 && (
            <ActionButton variant="secondary" onClick={back} disabled={sending}>
              이전
            </ActionButton>
          )}
          {step === 3 ? (
            <ActionButton
              onClick={() => void run()}
              disabled={!phoneOk || !consent}
              pending={sending}
              pendingLabel="질문을 보내는 중"
            >
              질문 보내기
            </ActionButton>
          ) : (
            <ActionButton onClick={next} disabled={step === 1 ? !type : !textOk}>
              다음
            </ActionButton>
          )}
        </div>
      }
    >
      <p className="q-step" aria-live="polite">
        <span className="q-step__num">{step}/3</span> {STEP_NAMES[step]}
      </p>

      {step === 1 && (
        <fieldset className="field">
          <legend className="field__label">어떤 질문인가요?</legend>
          <div className="type-list">
            {QUESTION_TYPES.map((t) => (
              <button
                key={t.type}
                type="button"
                className="type-option"
                aria-pressed={type === t.type}
                onClick={() => setType(t.type)}
              >
                <strong>{t.type}</strong>
                <span className="text-secondary">{t.desc}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {step === 2 && (
        <div className="field">
          <label className="field__label" htmlFor="q-text">
            질문 내용
          </label>
          <textarea
            id="q-text"
            className="textarea"
            rows={7}
            maxLength={MAX_QUESTION}
            value={text}
            aria-describedby="q-count q-hint"
            placeholder="예) 현재 임차인의 계약 기간이 언제까지인지 알고 싶어요"
            onChange={(e) => setText(e.target.value.slice(0, MAX_QUESTION))}
          />
          <div className="field__meta">
            <span id="q-hint" className="caption">
              {PRIVACY_HINT}
            </span>
            <span id="q-count" className="caption" aria-live="polite">
              {text.length}/{MAX_QUESTION}
            </span>
          </div>
        </div>
      )}

      {step === 3 && (
        <>
          <div className="field">
            <label className="field__label" htmlFor="q-phone">
              휴대폰 번호
            </label>
            <input
              id="q-phone"
              className="input"
              type="tel"
              inputMode="numeric"
              autoComplete="off"
              placeholder="01012345678"
              value={phone}
              aria-invalid={phoneError || undefined}
              aria-describedby={phoneError ? 'q-phone-error' : undefined}
              onChange={(e) => setPhone(normalizePhone(e.target.value))}
              onBlur={() => setPhoneTouched(true)}
            />
            {phoneError && (
              <p id="q-phone-error" className="error-text">
                <span aria-hidden="true">⚠</span>
                <span>{PHONE_ERROR}</span>
              </p>
            )}
          </div>
          <div className="consent">
            <label className="consent__row">
              <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
              <span>{CONSENT_LABEL}</span>
            </label>
            <button
              type="button"
              className="link-btn"
              aria-expanded={showDetail}
              aria-controls="consent-detail"
              onClick={() => setShowDetail((v) => !v)}
            >
              {showDetail ? '내용 닫기' : '내용 보기'}
            </button>
            {showDetail && (
              <dl id="consent-detail" className="consent__detail">
                {CONSENT_DETAIL.map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          {failed && (
            <ErrorState message={SEND_FAIL_TEXT} onRetry={() => void run()} retrying={sending} />
          )}
        </>
      )}
    </SheetScreen>
  )
}
