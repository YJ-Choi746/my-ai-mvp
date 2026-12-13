import { useState, useSyncExternalStore } from 'react'
import { useDemo } from '../state/DemoContext'
import { getEvents, subscribeEvents } from '../state/events'
import { useQuestion } from '../state/QuestionContext'

/**
 * 발표 시연 컨트롤. 화면 맨 아래에 접을 수 있게 두어 사용자 흐름을 가리지 않는다.
 * (app-shell 요구사항: 예시 데이터 채우기 · 오류 Fallback 체험 토글 · 시연 컨트롤은 흐름을 가리지 않음)
 */
export function DemoPanel() {
  const { fillSample, failNext, setFailNext } = useDemo()
  const { sent, answerArrived, arriveAnswer } = useQuestion()
  const eventCount = useSyncExternalStore(subscribeEvents, () => getEvents().length)
  const [open, setOpen] = useState(true)

  return (
    <aside className="demo" aria-label="시연용 컨트롤">
      <div className="demo__head">
        <span className="demo__label">시연용</span>
        <button
          type="button"
          className="btn btn--ghost"
          aria-expanded={open}
          aria-controls="demo-body"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? '접기' : '펼치기'}
        </button>
      </div>
      {open && (
        <div className="demo__body" id="demo-body">
          <button type="button" className="btn btn--secondary" onClick={fillSample}>
            예시 데이터 채우기
          </button>
          <label className="demo__toggle">
            <span>
              오류 Fallback 체험
              <span className="caption" style={{ display: 'block' }}>
                켜 두면 진단은 AI 설명 실패, 질문 보내기는 접수 실패로 처리돼요
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={failNext}
              onChange={(e) => setFailNext(e.target.checked)}
            />
          </label>
          <button type="button" className="btn btn--secondary" disabled={!sent || answerArrived} onClick={arriveAnswer}>
            답변 도착 체험
          </button>
          <p className="caption" style={{ margin: 0 }}>
            {sent ? (answerArrived ? '답변이 도착했어요' : '보낸 질문에 Mock 답변을 바로 보여 줘요') : '질문을 보낸 뒤 누를 수 있어요'}
            {' · '}
            <span aria-live="polite">기록된 이벤트 {eventCount}건</span>
          </p>
        </div>
      )}
    </aside>
  )
}
