import { useCallback, useState } from 'react'
import { SheetScreen } from '../components/Layout'
import { ActionButton } from '../components/States'
import {
  MARKETING_LABEL,
  MARKETING_NOTE,
  NOTIFY_CONSENT_DETAIL,
  NOTIFY_CONSENT_LABEL,
} from '../notify/rules'
import { PHONE_ERROR, isValidPhone, maskPhone, normalizePhone } from '../question/rules'
import { useSingleFlight } from '../state/useSingleFlight'

/**
 * 결과 알림톡 신청 (result-notification: 연락처와 수신 동의)
 * 번호 원본은 이 화면 상태에만 두고, 밖으로는 가린 번호만 넘긴다.
 */
export function NotifyScreen({
  addressLabel,
  onClose,
  onSubmit,
}: {
  addressLabel: string
  onClose: () => void
  onSubmit: (maskedPhone: string, marketing: boolean) => Promise<void>
}) {
  const [phone, setPhone] = useState('')
  const [touched, setTouched] = useState(false)
  const [consent, setConsent] = useState(false)
  const [marketing, setMarketing] = useState(false)
  const [showDetail, setShowDetail] = useState(false)

  const phoneOk = isValidPhone(phone)
  const phoneError = touched && phone.length > 0 && !phoneOk

  const submit = useCallback(async () => {
    if (!phoneOk || !consent) return
    await onSubmit(maskPhone(phone), marketing)
  }, [phoneOk, consent, onSubmit, phone, marketing])
  const [run, sending] = useSingleFlight(submit)

  return (
    <SheetScreen
      title="결과 알림톡 받기"
      subtitle={addressLabel}
      onBack={onClose}
      footer={
        <ActionButton disabled={!phoneOk || !consent} pending={sending} pendingLabel="보내는 중" onClick={() => void run()}>
          알림톡 보내기
        </ActionButton>
      }
    >
      <div className="field">
        <label className="field__label" htmlFor="n-phone">
          휴대폰 번호
        </label>
        <input
          id="n-phone"
          className="input"
          type="tel"
          inputMode="numeric"
          autoComplete="off"
          placeholder="01012345678"
          value={phone}
          aria-invalid={phoneError || undefined}
          aria-describedby={phoneError ? 'n-phone-error' : 'n-phone-hint'}
          onChange={(e) => setPhone(normalizePhone(e.target.value))}
          onBlur={() => setTouched(true)}
        />
        {phoneError ? (
          <p id="n-phone-error" className="error-text">
            <span aria-hidden="true">⚠</span>
            <span>{PHONE_ERROR}</span>
          </p>
        ) : (
          <p id="n-phone-hint" className="caption" style={{ margin: 0 }}>
            카카오톡이 없으면 문자로 보내요. 번호는 이 화면 밖에 저장하지 않아요.
          </p>
        )}
      </div>

      <div className="consent">
        <label className="consent__row">
          <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
          <span>{NOTIFY_CONSENT_LABEL}</span>
        </label>
        <button
          type="button"
          className="link-btn"
          aria-expanded={showDetail}
          aria-controls="notify-consent-detail"
          onClick={() => setShowDetail((v) => !v)}
        >
          {showDetail ? '내용 닫기' : '내용 보기'}
        </button>
        {showDetail && (
          <dl id="notify-consent-detail" className="consent__detail">
            {NOTIFY_CONSENT_DETAIL.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>

      <div className="consent consent--optional">
        <label className="consent__row">
          <input type="checkbox" checked={marketing} onChange={(e) => setMarketing(e.target.checked)} />
          <span>{MARKETING_LABEL}</span>
        </label>
        <p className="caption" style={{ margin: 0 }}>
          {MARKETING_NOTE}
        </p>
      </div>
    </SheetScreen>
  )
}
