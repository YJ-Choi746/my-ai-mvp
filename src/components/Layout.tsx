import type { ReactNode } from 'react'
import { IconBack } from './Icons'

/** 노랑 상단 + 흰 바텀시트 화면 틀 (Figma Hi-fi 구성) */
export function SheetScreen({
  title,
  subtitle,
  onBack,
  children,
  footer,
}: {
  title: string
  subtitle?: string
  onBack?: () => void
  children: ReactNode
  /** 시트 맨 아래 고정 영역 (주요 버튼) */
  footer?: ReactNode
}) {
  return (
    <>
      <header className="app__top">
        <div className="topbar">
          {onBack ? (
            <button type="button" className="icon-btn" onClick={onBack} aria-label="이전 단계로">
              <IconBack />
            </button>
          ) : null}
          <p className="app__logo">빌디</p>
        </div>
        <h1 className="headline" style={{ marginTop: 16 }}>
          {title}
        </h1>
        {subtitle ? (
          <p className="on-yellow-sub" style={{ margin: '4px 0 0' }}>
            {subtitle}
          </p>
        ) : null}
      </header>
      <main className="app__sheet">
        {children}
        {footer ? <div className="sheet__footer">{footer}</div> : null}
      </main>
    </>
  )
}

/** 안내 문구 (선택·준비 중 안내). 연한 노랑 바탕 + 아이콘 */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="notice" role="status">
      <span aria-hidden="true">ⓘ</span>
      <span>{children}</span>
    </p>
  )
}

/** 칩 하나 고르기. 선택된 칩은 aria-pressed */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onSelect,
}: {
  label: string
  options: readonly T[]
  value: T | null
  onSelect: (v: T) => void
}) {
  return (
    <fieldset className="field">
      <legend className="field__label">{label}</legend>
      <div className="chips">
        {options.map((opt) => (
          <button
            key={opt}
            type="button"
            className="chip"
            aria-pressed={value === opt}
            onClick={() => onSelect(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </fieldset>
  )
}
