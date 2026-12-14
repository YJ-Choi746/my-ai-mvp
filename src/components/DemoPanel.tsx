import { LOAD_FAIL_OPTIONS } from '../screens/ErrorScreen'
import { useState, useSyncExternalStore } from 'react'
import { useDemo } from '../state/DemoContext'
import { getEvents, subscribeEvents } from '../state/events'
import { useQuestion } from '../state/QuestionContext'

type Tab = 'demo' | 'error'

/**
 * 발표 시연 컨트롤. 오른쪽 위 [시연] 버튼으로 열고 닫는 작은 창이라
 * 하단 메뉴바와 사용자 흐름을 가리지 않는다.
 * [시연용] 과 [오류 체험] 을 탭으로 나눠 한 번에 한 묶음만 보인다.
 * (app-shell 요구사항: 예시 데이터 채우기 · 오류 Fallback 체험 토글 · 시연 컨트롤은 흐름을 가리지 않음)
 */
export function DemoPanel() {
  const { fillSample, failNext, setFailNext, loadFail, setLoadFail } = useDemo()
  const { sent, answerArrived, arriveAnswer } = useQuestion()
  const eventCount = useSyncExternalStore(subscribeEvents, () => getEvents().length)
  const [open, setOpen] = useState(false)
  const [tab, setTab] = useState<Tab>('demo')

  return (
    <aside className="demo" aria-label="시연용 컨트롤">
      <button
        type="button"
        className={`demo__fab${failNext ? ' is-error' : ''}`}
        aria-label="시연 도구"
        aria-expanded={open}
        aria-controls={open ? 'demo-pop' : undefined}
        onClick={() => setOpen((v) => !v)}
      >
        시연{failNext ? <span className="demo__dot" aria-hidden="true" /> : null}
      </button>

      {open && (
        <div className="demo__pop" id="demo-pop">
          <div className="demo__head">
            <div className="demo__tabs" role="tablist" aria-label="시연 도구 고르기">
              <button
                type="button"
                role="tab"
                id="demo-tab-demo"
                className="demo__tab"
                aria-selected={tab === 'demo'}
                aria-controls="demo-panel"
                onClick={() => setTab('demo')}
              >
                시연용
              </button>
              <button
                type="button"
                role="tab"
                id="demo-tab-error"
                className={`demo__tab demo__tab--error${failNext ? ' is-on' : ''}`}
                aria-selected={tab === 'error'}
                aria-controls="demo-panel"
                onClick={() => setTab('error')}
              >
                오류 체험{failNext ? ' · 켜짐' : ''}
              </button>
            </div>
            <button type="button" className="btn btn--ghost demo__close" onClick={() => setOpen(false)}>
              닫기
            </button>
          </div>

          {tab === 'demo' ? (
            <div className="demo__body" id="demo-panel" role="tabpanel" aria-labelledby="demo-tab-demo">
              <div className="demo__row">
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    fillSample()
                    setOpen(false)
                  }}
                >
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
                {sent
                  ? answerArrived
                    ? '답변이 도착했어요'
                    : '보낸 질문에 Mock 답변을 바로 보여 줘요'
                  : '답변 도착은 질문을 보낸 뒤 누를 수 있어요'}
                {' · '}
                <span aria-live="polite">기록된 이벤트 {eventCount}건</span>
              </p>
            </div>
          ) : (
            <div className="demo__body" id="demo-panel" role="tabpanel" aria-labelledby="demo-tab-error">
              <label className="demo__toggle">
                <span>
                  오류 Fallback 체험
                  <span className="caption" style={{ display: 'block' }}>
                    켜 두면 진단은 AI 설명 실패, 질문·알림톡 보내기는 실패로 처리돼요
                  </span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={failNext}
                  onChange={(e) => setFailNext(e.target.checked)}
                />
              </label>
              <fieldset className="demo__fails">
                <legend>
                  진단 로딩 실패 체험
                  <span className="caption" style={{ display: 'block' }}>
                    고르면 다음 진단 1번이 그 이유로 실패하고 토스트가 떠요
                  </span>
                </legend>
                {[{ code: null, label: '끔' }, ...LOAD_FAIL_OPTIONS].map((o) => (
                  <label key={o.label}>
                    <input type="radio" name="load-fail" checked={loadFail === o.code} onChange={() => setLoadFail(o.code)} />
                    {o.label}
                  </label>
                ))}
              </fieldset>
            </div>
          )}
        </div>
      )}
    </aside>
  )
}
