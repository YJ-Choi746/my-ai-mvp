import { useState } from 'react'
import { Notice, SheetScreen } from '../components/Layout'
import { ActionButton, EmptyState } from '../components/States'
import type { DiagnosisResult } from '../mocks/types'
import {
  ALREADY_SENT,
  SENT_GUIDE,
  WAITING_REASON,
  WAITING_TITLE,
  WAITLIST_DONE,
  WAITLIST_LABEL,
  WAITLIST_NOTICE,
  buildMockAnswer,
  summarize,
  type SentQuestion,
} from '../question/rules'
import { formatAsOf, formatDistance, formatEok } from '../report/view'

/**
 * 접수 완료 화면. 두 번째 질문 시도(already)일 때도 같은 화면에 "이미 보냈어요" 안내를 붙여 쓴다.
 * 답변 전에는 Empty 상태, [답변 도착 체험] 후에는 Mock 답변 카드.
 */
export function SentScreen({
  sent,
  already,
  result,
  answerArrived,
  waitlisted,
  onWaitlist,
  onClose,
}: {
  sent: SentQuestion
  already: boolean
  result: DiagnosisResult
  answerArrived: boolean
  waitlisted: boolean
  onWaitlist: () => void
  onClose: () => void
}) {
  const answer = answerArrived ? buildMockAnswer(sent, result) : null

  return (
    <SheetScreen
      title={already ? '이미 질문을 보냈어요' : '질문을 보냈어요'}
      subtitle={already ? undefined : SENT_GUIDE}
      onBack={onClose}
      footer={<ActionButton onClick={onClose}>리포트로 돌아가기</ActionButton>}
    >
      {already && <Notice>{ALREADY_SENT}</Notice>}

      <section className="card card--group report__section" aria-labelledby="sent-title">
        <h2 id="sent-title" className="report__h2">
          보낸 질문
        </h2>
        <dl className="sent">
          <div>
            <dt>질문 유형</dt>
            <dd>{sent.type}</dd>
          </div>
          {sent.label && (
            <div>
              <dt>항목</dt>
              <dd>{sent.label}</dd>
            </div>
          )}
          <div>
            <dt>질문 요약</dt>
            <dd>{summarize(sent.text)}</dd>
          </div>
          <div>
            <dt>알림 받을 번호</dt>
            <dd>{sent.maskedPhone}</dd>
          </div>
        </dl>
      </section>

      {answer ? (
        <AnswerCard answer={answer} />
      ) : (
        <EmptyState title={WAITING_TITLE} reason={WAITING_REASON} />
      )}

      {(answer || already) && (
        <section className="report__section manager" aria-label="심층 질문">
          <p className="text-secondary" style={{ margin: 0 }}>
            더 자세히 묻고 싶다면 심층 질문을 준비하고 있어요.
          </p>
          <ActionButton variant="secondary" onClick={onWaitlist} disabled={waitlisted}>
            {waitlisted ? WAITLIST_DONE : WAITLIST_LABEL}
          </ActionButton>
          {waitlisted && <Notice>{WAITLIST_NOTICE}</Notice>}
        </section>
      )}
    </SheetScreen>
  )
}

function AnswerCard({ answer }: { answer: ReturnType<typeof buildMockAnswer> }) {
  const [reaction, setReaction] = useState<'up' | 'down' | null>(null)
  return (
    <section className="card card--group report__section answer" aria-labelledby="answer-title">
      <h2 id="answer-title" className="report__h2">
        답변
        <span className="answer__badge">시연용 예시 답변</span>
      </h2>
      <p className="answer__by">
        <strong>{answer.author}</strong> · {answer.credential}
        <span className="caption"> · {answer.answeredAt}</span>
      </p>
      <p style={{ margin: 0 }}>{answer.body}</p>
      {answer.range && (
        <p className="price-range" data-price="range" style={{ fontSize: 20 }}>
          {answer.range.min}억 ~ {answer.range.max}억 원
        </p>
      )}
      {answer.comps.length > 0 && (
        <ol className="comps" aria-label="답변의 비교 거래">
          {answer.comps.map((c) => (
            <li key={c.id} className="comp" data-price="comp">
              <div className="comp__main">
                <strong>{formatEok(c.amount)}</strong>
                <span className="text-secondary">
                  {c.buildingType} · {formatAsOf(c.dealDate)} 거래 · {formatDistance(c.distanceM)} 거리
                </span>
              </div>
              <span className="caption">출처: {c.sourceName}</span>
            </li>
          ))}
        </ol>
      )}
      <div className="reactions" role="group" aria-label="답변 평가">
        <button
          type="button"
          className="chip"
          aria-pressed={reaction === 'up'}
          aria-label="도움이 됐어요"
          onClick={() => setReaction('up')}
        >
          👍
        </button>
        <button
          type="button"
          className="chip"
          aria-pressed={reaction === 'down'}
          aria-label="도움이 안 됐어요"
          onClick={() => setReaction('down')}
        >
          👎
        </button>
      </div>
    </section>
  )
}
