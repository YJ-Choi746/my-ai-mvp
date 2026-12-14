import { useState } from 'react'
import { Modal } from '../components/Modal'

/**
 * 내 계정에 매물 저장 → 로그인 / 회원가입 / 비밀번호 재설정 (Figma D0-3-1 · D0-3-2 · D0-3-3)
 * 시연판: 서버가 없어 실제 로그인·메일 발송은 하지 않는다. 비밀번호는 이 창 안에만 있고 닫으면 사라진다.
 * 계정은 이메일만 메모리에 두며, [오류 체험] 이 켜져 있으면 로그인이 실패한다.
 */
export const LOGIN_FAIL = '비밀번호가 맞는지 확인해주세요'
export const EMAIL_ERROR = '이메일 주소를 다시 확인해주세요'
export const SIGNUP_NEED = '이메일과 비밀번호(8자 이상)를 입력하면 바로 가입돼요'
export const CONSENT_REQUIRED = '카카오톡으로 받을지 선택해주세요'

const isEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim())

type Mode = 'login' | 'reset' | 'signupDone'

export function AuthModal({
  failNext,
  onClose,
  onLoggedIn,
}: {
  failNext: boolean
  onClose: () => void
  /** 로그인 또는 가입 완료. notify 는 가입 때 고른 알림 수신 여부 */
  onLoggedIn: (email: string, opts: { signedUp: boolean; notify?: boolean }) => void
}) {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPw, setShowPw] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [notify, setNotify] = useState<boolean | null>(null)
  const [consentError, setConsentError] = useState(false)
  const [resetSent, setResetSent] = useState(false)

  const login = () => {
    if (!isEmail(email)) return setError(EMAIL_ERROR)
    if (!password || failNext) return setError(LOGIN_FAIL)
    onLoggedIn(email.trim(), { signedUp: false })
  }

  const signup = () => {
    if (!isEmail(email) || password.length < 8) return setError(SIGNUP_NEED)
    setError(null)
    setMode('signupDone')
  }

  const finishSignup = () => {
    if (notify === null) return setConsentError(true)
    onLoggedIn(email.trim(), { signedUp: true, notify })
  }

  if (mode === 'reset') {
    return (
      <Modal labelledBy="auth-title" onClose={onClose}>
        <h2 id="auth-title" className="modal__title">
          비밀번호 재설정
        </h2>
        <p className="modal__desc">가입한 이메일을 입력하면 비밀번호를 다시 정할 수 있는 링크를 보내 드려요.</p>
        <label className="modal__field">
          <span className="modal__label">이메일</span>
          <input
            className="modal__input"
            type="email"
            autoComplete="off"
            placeholder="buildy@example.com"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value)
              setResetSent(false)
            }}
          />
        </label>
        {resetSent && (
          <p className="modal__note" role="status">
            재설정 링크를 보냈어요. 시연판이라 실제 메일은 가지 않아요.
          </p>
        )}
        <button type="button" className="btn btn--primary" disabled={!isEmail(email)} onClick={() => setResetSent(true)}>
          재설정 링크 보내기
        </button>
        <button type="button" className="modal__link modal__link--center" onClick={() => setMode('login')}>
          로그인으로 돌아가기
        </button>
      </Modal>
    )
  }

  if (mode === 'signupDone') {
    return (
      <Modal labelledBy="auth-title" onClose={onClose}>
        <span className="modal__check" aria-hidden="true">
          <svg width="28" height="28" viewBox="0 0 24 24">
            <path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <h2 id="auth-title" className="modal__title">
          회원가입 완료
        </h2>
        <p className="modal__desc modal__desc--center">{email.trim()}</p>
        <fieldset className="modal__consent">
          <legend>카카오톡으로도 결과를 받을까요?</legend>
          <div className="modal__radios">
            <label>
              <input
                type="radio"
                name="signup-notify"
                checked={notify === true}
                onChange={() => {
                  setNotify(true)
                  setConsentError(false)
                }}
              />
              예
            </label>
            <label>
              <input
                type="radio"
                name="signup-notify"
                checked={notify === false}
                onChange={() => {
                  setNotify(false)
                  setConsentError(false)
                }}
              />
              아니오
            </label>
          </div>
        </fieldset>
        <p className="modal__note">예를 고르면 휴대폰 번호를 넣는 화면으로 이어져요. 정보성 안내만 보내요.</p>
        <button type="button" className="btn btn--primary" onClick={finishSignup}>
          매물 저장하기
        </button>
        {consentError && (
          <p className="modal__error modal__error--center" role="alert">
            {CONSENT_REQUIRED}
          </p>
        )}
      </Modal>
    )
  }

  return (
    <Modal labelledBy="auth-title" onClose={onClose}>
      <h2 id="auth-title" className="modal__title">
        로그인
      </h2>
      <label className="modal__field">
        <span className="modal__label">이메일</span>
        <input
          className="modal__input"
          type="email"
          autoComplete="off"
          placeholder="buildy@example.com"
          value={email}
          aria-invalid={error === EMAIL_ERROR || undefined}
          onChange={(e) => {
            setEmail(e.target.value)
            setError(null)
          }}
        />
      </label>
      <label className="modal__field">
        <span className="modal__label">비밀번호</span>
        <span className={`modal__pw${error === LOGIN_FAIL ? ' is-error' : ''}`}>
          <input
            className="modal__input"
            type={showPw ? 'text' : 'password'}
            autoComplete="off"
            placeholder="비밀번호"
            value={password}
            aria-invalid={error === LOGIN_FAIL || undefined}
            aria-describedby={error ? 'auth-error' : undefined}
            onChange={(e) => {
              setPassword(e.target.value)
              setError(null)
            }}
          />
          <button
            type="button"
            className="modal__eye"
            aria-label={showPw ? '비밀번호 숨기기' : '비밀번호 보기'}
            aria-pressed={showPw}
            onClick={() => setShowPw((v) => !v)}
          >
            <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z" />
              <circle cx="12" cy="12" r="3" />
              {!showPw && <path d="M3 3l18 18" />}
            </svg>
          </button>
        </span>
      </label>
      {error && (
        <p id="auth-error" className="modal__error" role="alert">
          {error}
        </p>
      )}
      <button type="button" className="btn btn--primary" onClick={login}>
        로그인
      </button>
      <div className="modal__links">
        <button type="button" className="modal__link" onClick={() => setMode('reset')}>
          ID/PW 찾기
        </button>
        <button type="button" className="modal__link" onClick={signup}>
          회원가입
        </button>
      </div>
    </Modal>
  )
}
