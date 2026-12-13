import type { SentQuestion } from '../question/rules'

/**
 * 질문 접수 Mock. 연락처 원본은 받지 않는다 — 화면이 가린 번호만 넘긴다.
 * fail 이 true 면 접수 실패 ([오류 Fallback 체험]).
 */
export async function submitQuestion(
  q: SentQuestion,
  { fail = false, delayMs = 800 }: { fail?: boolean; delayMs?: number } = {},
): Promise<SentQuestion> {
  await new Promise((r) => setTimeout(r, delayMs))
  if (fail) throw new Error('SEND_FAILED')
  return q
}
