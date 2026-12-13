import { ActionButton } from '../components/States'
import { DIAGNOSIS_STEPS } from '../mocks/types'

/**
 * 진단 로딩 (diagnosis-report 요구사항 "단계별 진단 로딩", NFR-01)
 * Figma Hi-fi D0-2 249:1392 구성(단계 칩 + 뼈대 카드). 명세에 따라 상단을 노랑 대신 회색으로 해
 * 리포트 화면과 구분한다 (Day 08 UT Blocker #1: 로딩과 결과를 구분하지 못함).
 */
export function LoadingScreen({
  current,
  done,
  onOpenReport,
}: {
  /** 진행 중인 단계 (0~2). done 이면 모두 ✓ */
  current: number
  done: boolean
  onOpenReport: () => void
}) {
  const at = done ? DIAGNOSIS_STEPS.length : current
  return (
    <>
      <header className="app__top app__top--loading">
        <p className="app__logo">빌디</p>
        <h1 className="headline" style={{ marginTop: 16 }}>
          {done ? '진단이 끝났어요' : '진단 중 · 잠시만 기다려 주세요'}
        </h1>
        <p className="text-secondary" style={{ margin: '4px 0 0' }}>
          완료되면 리포트를 바로 보여 드려요.
        </p>
        <ol className="step-chips" role="status" aria-live="polite" aria-label="진단 단계">
          {DIAGNOSIS_STEPS.map((label, i) => {
            const status = i < at ? 'done' : i === at ? 'active' : 'todo'
            return (
              <li key={label} className={`step-chip step-chip--${status}`}>
                <span aria-hidden="true">{status === 'done' ? '✓' : status === 'active' ? '●' : ''}</span>
                {label}
                <span className="visually-hidden">
                  {status === 'done' ? ' 완료' : status === 'active' ? ' 진행 중' : ' 대기'}
                </span>
              </li>
            )
          })}
        </ol>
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
        <div className="sheet__footer">
          <ActionButton disabled={!done} onClick={onOpenReport}>
            리포트 보기
          </ActionButton>
        </div>
      </main>
    </>
  )
}
