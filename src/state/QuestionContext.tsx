import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import type { SentQuestion } from '../question/rules'

/**
 * 진단 1건 동안의 질문 상태 (메모리에만, 새로고침하면 사라짐).
 * 새 진단을 시작하면 reset 한다 → 진단 1건당 무료 질문 1개.
 */
interface QuestionState {
  sent: SentQuestion | null
  setSent: (q: SentQuestion) => void
  /** [답변 도착 체험] */
  answerArrived: boolean
  arriveAnswer: () => void
  waitlisted: boolean
  setWaitlisted: () => void
  reset: () => void
}

const Ctx = createContext<QuestionState | null>(null)

export function QuestionProvider({ children }: { children: ReactNode }) {
  const [sent, setSentState] = useState<SentQuestion | null>(null)
  const [answerArrived, setArrived] = useState(false)
  const [waitlisted, setWait] = useState(false)

  const setSent = useCallback((q: SentQuestion) => setSentState(q), [])
  const arriveAnswer = useCallback(() => setArrived(true), [])
  const setWaitlisted = useCallback(() => setWait(true), [])
  const reset = useCallback(() => {
    setSentState(null)
    setArrived(false)
    setWait(false)
  }, [])

  const value = useMemo(
    () => ({ sent, setSent, answerArrived, arriveAnswer, waitlisted, setWaitlisted, reset }),
    [sent, setSent, answerArrived, arriveAnswer, waitlisted, setWaitlisted, reset],
  )
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useQuestion(): QuestionState {
  const v = useContext(Ctx)
  if (!v) throw new Error('useQuestion 은 QuestionProvider 안에서만 쓸 수 있어요')
  return v
}
