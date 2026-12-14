import { useEffect, useState } from 'react'
import { ActionButton } from '../components/States'
import { DIAGNOSIS_ESTIMATE_MS, DIAGNOSIS_STEPS } from '../mocks/types'

/**
 * AI 대기 (diagnosis-report 요구사항 "단계별 진단 로딩", NFR-01 · AI 3장면 ① 대기)
 * - 3단계 진행 문구: 입력 확인 중 → AI 분석 중 → 결과 정리 중
 * - 2~3초 타이머: 진행 막대 + "약 N초 남았어요"
 * - 분석 중 [리포트 보기] 비활성(Active), 선택 [취소]
 * Figma Hi-fi D0-2 249:1392 구성(단계 칩 + 뼈대 카드). 명세에 따라 상단을 노랑 대신 회색으로 해
 * 리포트 화면과 구분한다 (Day 08 UT Blocker #1: 로딩과 결과를 구분하지 못함).
 */
export function LoadingScreen({
  current,
  done,
  onOpenReport,
  onCancel,
}: {
  /** 진행 중인 단계 (0~2). done 이면 모두 ✓ */
  current: number
  done: boolean
  onOpenReport: () => void
  /** 분석을 멈추고 주소 화면으로 (입력값은 그대로) */
  onCancel: () => void
}) {
  const at = done ? DIAGNOSIS_STEPS.length : current
  const elapsed = useElapsed(!done)
  const percent = done ? 100 : Math.min(95, Math.round((elapsed / DIAGNOSIS_ESTIMATE_MS) * 100))
  const left = Math.ceil((DIAGNOSIS_ESTIMATE_MS - elapsed) / 1000)
  const timerText = done ? '분석 완료' : left > 0 ? `약 ${left}초 남았어요` : '거의 다 됐어요'

  return (
    <>
      <header className="app__top app__top--loading">
        <p className="app__logo">빌디</p>
        <h1 className="headline" style={{ marginTop: 16 }}>
          {done ? '진단이 끝났어요' : '진단 중 · 잠시만 기다려 주세요'}
        </h1>
        <p className="text-secondary" style={{ margin: '4px 0 0' }}>
          {done ? '[리포트 보기] 를 눌러 결과를 확인하세요.' : '끝나면 [리포트 보기] 가 켜져요.'}
        </p>
        <ol className="step-chips" role="status" aria-live="polite" aria-label="진단 단계">
          {DIAGNOSIS_STEPS.map((label, i) => {
            const status = i < at ? 'done' : i === at ? 'active' : 'todo'
            return (
              <li key={label} className={`step-chip step-chip--${status}`}>
                <span aria-hidden="true">{status === 'done' ? '✓' : status === 'active' ? '●' : ''}</span>
                {label}
                <span className="visually-hidden">
                  {status === 'done' ? ' 완료' : status === 'active' ? ' 진행' : ' 대기'}
                </span>
              </li>
            )
          })}
        </ol>
        <div className="timer">
          <div
            className="timer__bar"
            role="progressbar"
            aria-label="진단 진행률"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
          >
            <span style={{ width: `${percent}%` }} />
          </div>
          <span className="timer__text">{timerText}</span>
        </div>
      </header>
      <main className="app__sheet" aria-busy={!done}>
        {[3, 3, 4].map((lines, i) => (
          <div key={i} className="skeleton card card--group" aria-hidden="true">
            {Array.from({ length: lines }, (_, j) => (
              <span key={j} className="skeleton__line" style={{ width: `${[45, 85, 70, 60][j]}%` }} />
            ))}
          </div>
        ))}
        <p className="caption" style={{ margin: 0 }}>
          공개 데이터의 범위에 따라 일부 항목은 제공되지 않을 수 있어요.
          <br />
          출처: 국토교통부 실거래가 · 건축물대장 · 토지이용계획
        </p>
        <div className="sheet__footer report__actions">
          {!done && (
            <ActionButton variant="secondary" onClick={onCancel}>
              취소
            </ActionButton>
          )}
          <ActionButton disabled={!done} onClick={onOpenReport}>
            리포트 보기
          </ActionButton>
        </div>
      </main>
    </>
  )
}

/** 화면이 열린 뒤 지난 시간(ms). running 이 false 가 되면 멈춘다 */
function useElapsed(running: boolean): number {
  const [start] = useState(() => Date.now())
  const [now, setNow] = useState(start)
  useEffect(() => {
    if (!running) return
    const t = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(t)
  }, [running])
  return now - start
}
