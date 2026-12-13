import type { ButtonHTMLAttributes, ReactNode } from 'react'

/**
 * 화면 5대 상태 공통 컴포넌트 (app-shell 요구사항 "화면 5대 상태 공통 규칙")
 * - Loading: 단계 문구 3개 (LoadingSteps)
 * - Empty: 이유 + 다음 행동 버튼 (EmptyState)
 * - Error: 오류 문구 + [다시 시도] + 다른 방법 (ErrorState)
 * - Active: 처리 중 버튼 비활성 (ActionButton + useSingleFlight)
 */

export function LoadingSteps({
  steps,
  current,
  title = '진단 중 · 잠시만 기다려 주세요',
}: {
  steps: readonly string[]
  /** 지금 진행 중인 단계 번호. steps.length 이면 모두 끝남 */
  current: number
  title?: string
}) {
  return (
    <section className="state" role="status" aria-live="polite" aria-busy={current < steps.length}>
      <p className="title">{title}</p>
      <ol className="steps">
        {steps.map((label, i) => {
          const status = i < current ? 'done' : i === current ? 'active' : 'todo'
          return (
            <li key={label} className={`steps__item steps__item--${status}`}>
              <span className="steps__mark" aria-hidden="true">
                {status === 'done' ? '✓' : i + 1}
              </span>
              <span>{label}</span>
              <span className="visually-hidden">
                {status === 'done' ? ' 완료' : status === 'active' ? ' 진행 중' : ' 대기'}
              </span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}

export function EmptyState({ title, reason, action }: { title: string; reason: string; action?: ReactNode }) {
  return (
    <section className="state card card--group">
      <p className="title">{title}</p>
      <p className="text-secondary" style={{ margin: 0 }}>
        {reason}
      </p>
      {action}
    </section>
  )
}

export function ErrorState({
  message,
  onRetry,
  retrying = false,
  alternative,
}: {
  message: string
  onRetry: () => void
  retrying?: boolean
  /** 다른 방법 안내 (예: 다른 주소로 진단하기) */
  alternative?: ReactNode
}) {
  return (
    <section className="state card card--group" role="alert">
      <p className="error-text">
        <span aria-hidden="true">⚠</span>
        <span>{message}</span>
      </p>
      <ActionButton onClick={onRetry} pending={retrying} pendingLabel="다시 시도하는 중">
        다시 시도
      </ActionButton>
      {alternative}
    </section>
  )
}

type ActionButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost'
  /** 처리 중이면 비활성 + 문구 변경 */
  pending?: boolean
  pendingLabel?: string
}

export function ActionButton({
  variant = 'primary',
  pending = false,
  pendingLabel,
  disabled,
  children,
  className = '',
  ...rest
}: ActionButtonProps) {
  return (
    <button
      type="button"
      className={`btn btn--${variant} ${className}`.trim()}
      disabled={disabled || pending}
      aria-busy={pending || undefined}
      {...rest}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </button>
  )
}
