import type { NotifyMessage } from '../notify/rules'

/**
 * 결과 알림톡 발송 Mock. 실제 카카오 API·서버 요청 없음.
 * 연락처 원본은 받지 않는다 — 화면이 가린 번호만 넘긴다. fail 이면 발송 실패([오류 Fallback 체험]).
 */
export async function sendResultNotification(
  _req: { maskedPhone: string; message: NotifyMessage },
  { fail = false, delayMs = 800 }: { fail?: boolean; delayMs?: number } = {},
): Promise<void> {
  await new Promise((r) => setTimeout(r, delayMs))
  if (fail) throw new Error('NOTIFY_FAILED')
}
