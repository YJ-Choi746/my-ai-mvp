import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useDemo } from '../state/DemoContext'
import { getEvents, subscribeEvents } from '../state/events'
import { useQuestion } from '../state/QuestionContext'

type Tab = 'demo' | 'error'

/**
 * 발표 시연 컨트롤. 화면 맨 아래에 접을 수 있게 두어 사용자 흐름을 가리지 않는다.
 * [시연용] 과 [오류 체험] 을 탭으로 나눠, 한 번에 한 묶음만 보이게 한다.
 * (app-shell 요구사항: 예시 데이터 채우기 · 오류 Fallback 체험 토글 · 시연 컨트롤은 흐름을 가리지 않음)
 */
export function DemoPanel() {
  const { fillSample, failNext, setFailNext } = useDemo()
  const { sent, answerArrived, arriveAnswer } = useQuestion()
  const eventCount = useSyncExternalStore(subscribeEvents, () => getEvents().length)
  /** null 이면 접힌 상태 (탭만 보임) */
  const [tab, setTab] = useState<Tab | null>('demo')

  // 리포트 하단 고정 고지가 시연 영역 바로 위에 붙도록 높이를 --demo-h 로 알려 준다
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = ref.current
    const app = el?.parentElement
    if (!el || !app || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => app.style.setProperty('--demo-h', `${el.offsetHeight}px`))
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  // 같은 탭을 다시 누르면 접힘
  const pick = (t: Tab) => setTab((cur) => (cur === t ? null : t))

  return (
    <aside ref={ref} className="demo" aria-label="시연용 컨트롤">
      <div className="demo__head">
        <div className="demo__tabs" role="tablist" aria-label="시연 도구 고르기">
          <button
            type="button"
            role="tab"
            id="demo-tab-demo"
            className="demo__tab"
            aria-selected={tab === 'demo'}
            aria-controls={tab === 'demo' ? 'demo-panel' : undefined}
            onClick={() => pick('demo')}
          >
            시연용
          </button>
          <button
            type="button"
            role="tab"
            id="demo-tab-error"
            className={`demo__tab demo__tab--error${failNext ? ' is-on' : ''}`}
            aria-selected={tab === 'error'}
            aria-controls={tab === 'error' ? 'demo-panel' : undefined}
            onClick={() => pick('error')}
          >
            오류 체험{failNext ? ' · 켜짐' : ''}
          </button>
        </div>
        {tab && (
          <button type="button" className="btn btn--ghost demo__close" onClick={() => setTab(null)}>
            접기
          </button>
        )}
      </div>

      {tab === 'demo' && (
        <div className="demo__body" id="demo-panel" role="tabpanel" aria-labelledby="demo-tab-demo">
          <div className="demo__row">
            <button type="button" className="btn btn--secondary" onClick={fillSample}>
              예시 데이터 채우기
            </button>
            <button
              type="button"
              className="btn btn--secondary"
              disabled={!sent || answerArrived}
              onClick={arriveAnswer}
            >
              답변 도착 체험
            </button>
          </div>
          <p className="caption" style={{ margin: 0 }}>
            {sent ? (answerArrived ? '답변이 도착했어요' : '보낸 질문에 Mock 답변을 바로 보여 줘요') : '답변 도착은 질문을 보낸 뒤 누를 수 있어요'}
            {' · '}
            <span aria-live="polite">기록된 이벤트 {eventCount}건</span>
          </p>
        </div>
      )}

      {tab === 'error' && (
        <div className="demo__body" id="demo-panel" role="tabpanel" aria-labelledby="demo-tab-error">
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
        </div>
      )}
    </aside>
  )
}
