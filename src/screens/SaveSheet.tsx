import { Modal } from '../components/Modal'
import { ACCOUNT_CTA, ACCOUNT_CTA_DESC, NOTIFY_CTA, NOTIFY_CTA_DESC, SAVE_SHEET_TITLE } from '../notify/rules'

/**
 * [결과 저장하기] 선택 창: 카카오톡으로 받기 · 내 계정에 저장 (아래에서 올라옴)
 * 이미 한 방법은 상태를 같이 보여 주고, 다시 누르면 보낸 메시지·알림함을 연다.
 */
export function SaveSheet({
  kakao,
  accountSaved,
  onKakao,
  onAccount,
  onClose,
}: {
  kakao: { status: 'sent' | 'inbox'; maskedPhone: string } | null
  accountSaved: boolean
  onKakao: () => void
  onAccount: () => void
  onClose: () => void
}) {
  const kakaoState = kakao
    ? kakao.status === 'sent'
      ? `보냄 · ${kakao.maskedPhone} · 메시지 보기`
      : '보내지 못해 알림함에 저장됨 · 보기'
    : null
  return (
    <Modal variant="sheet" labelledBy="save-title" onClose={onClose}>
      <span className="explore__grip" aria-hidden="true" />
      <h2 id="save-title" className="modal__title modal__title--left">
        {SAVE_SHEET_TITLE}
      </h2>
      <ul className="save-options">
        <li>
          <button type="button" className="save-option" onClick={onKakao}>
            <span className="save-option__icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round">
                <path d="M12 4.5c-4.7 0-8.5 2.9-8.5 6.6 0 2.4 1.6 4.4 4 5.6l-.9 3.3 3.8-2.4c.5.1 1 .1 1.6.1 4.7 0 8.5-2.9 8.5-6.6S16.7 4.5 12 4.5Z" />
              </svg>
            </span>
            <span className="save-option__text">
              <strong>{NOTIFY_CTA}</strong>
              <span>{kakaoState ?? NOTIFY_CTA_DESC}</span>
            </span>
            <span aria-hidden="true">›</span>
          </button>
        </li>
        <li>
          <button type="button" className="save-option" onClick={onAccount}>
            <span className="save-option__icon" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="12" cy="8" r="3.5" />
                <path d="M5 20c.6-3.8 3.4-5.8 7-5.8s6.4 2 7 5.8" />
              </svg>
            </span>
            <span className="save-option__text">
              <strong>{ACCOUNT_CTA}</strong>
              <span>{accountSaved ? '저장됨 · 내 계정의 저장한 매물에 있어요' : ACCOUNT_CTA_DESC}</span>
            </span>
            <span aria-hidden="true">›</span>
          </button>
        </li>
      </ul>
    </Modal>
  )
}
