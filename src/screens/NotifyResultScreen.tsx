import { SheetScreen } from '../components/Layout'
import { ActionButton } from '../components/States'
import {
  NOTIFY_FAIL_TEXT,
  NOTIFY_INBOX_TITLE,
  NOTIFY_PREVIEW_NOTE,
  NOTIFY_SENT_TITLE,
  formatTime,
  type NotifyRecord,
} from '../notify/rules'

/**
 * 알림톡 발송 완료 / 사이트 알림함 (result-notification)
 * - 보냄: 가린 번호 + 보낸 시각 + 알림톡 미리보기
 * - 실패: 알림함 저장 안내 + 저장된 메시지 + [다시 보내기]
 */
export function NotifyResultScreen({
  record,
  onResend,
  resending,
  onClose,
}: {
  record: NotifyRecord
  onResend: () => void
  resending: boolean
  onClose: () => void
}) {
  const sent = record.status === 'sent'
  const { message } = record
  return (
    <SheetScreen
      title={sent ? NOTIFY_SENT_TITLE : NOTIFY_INBOX_TITLE}
      subtitle={`${record.maskedPhone} · ${formatTime(record.at)}`}
      onBack={onClose}
      footer={<ActionButton onClick={onClose}>리포트로 돌아가기</ActionButton>}
    >
      {!sent && (
        <section className="state card card--group" role="alert">
          <p className="error-text">
            <span aria-hidden="true">⚠</span>
            <span>{NOTIFY_FAIL_TEXT}</span>
          </p>
          <ActionButton onClick={onResend} pending={resending} pendingLabel="다시 보내는 중">
            다시 보내기
          </ActionButton>
        </section>
      )}

      <section className="report__section" aria-label={sent ? '알림톡 미리보기' : '사이트 알림함'}>
        <h2 className="report__h2">{sent ? '보낸 메시지' : '사이트 알림함 · 1건'}</h2>
        {sent && (
          <p className="caption" style={{ margin: 0 }}>
            {NOTIFY_PREVIEW_NOTE}
          </p>
        )}
        <article className={sent ? 'talk' : 'talk talk--inbox'} aria-label="알림 메시지">
          <p className="talk__badge">{sent ? '알림톡 도착' : '저장된 알림'}</p>
          <div className="talk__bubble">
            <strong className="talk__title">{message.title}</strong>
            {message.lines.map((l) => (
              <p key={l} className="talk__line">
                {l}
              </p>
            ))}
            <button type="button" className="talk__link" onClick={onClose}>
              {message.linkLabel}
            </button>
            <p className="talk__foot">{message.footer}</p>
          </div>
        </article>
        {record.marketing && (
          <p className="caption" style={{ margin: 0 }}>
            시세 변동 알림(광고성)에도 동의하셨어요. 이 메시지와 따로 보내요.
          </p>
        )}
      </section>
    </SheetScreen>
  )
}
