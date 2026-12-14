import { useEffect, useRef, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/**
 * 앱 화면 위에 뜨는 작은 창 (Figma D0-3 로그인 계열 모달).
 * 앱 맨 위 #modal-root 에 그려 아이폰 틀 안을 덮는다. Esc · [닫기] 로 닫힘.
 */
export function Modal({
  labelledBy,
  onClose,
  children,
  variant = 'dialog',
}: {
  /** dialog: 가운데 창, sheet: 아래에서 올라오는 선택 창 */
  variant?: 'dialog' | 'sheet'
  labelledBy: string
  onClose: () => void
  children: ReactNode
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('input, button:not(.modal__close)')?.focus()
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const root = typeof document !== 'undefined' ? document.getElementById('modal-root') : null
  const node = (
    <div
      className={`modal-backdrop modal-backdrop--${variant}`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div ref={ref} className={`modal modal--${variant}`} role="dialog" aria-modal="true" aria-labelledby={labelledBy}>
        <button type="button" className="modal__close" aria-label="닫기" onClick={onClose}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 2l12 12M14 2 2 14" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
          </svg>
        </button>
        {children}
      </div>
    </div>
  )
  return root ? createPortal(node, root) : node
}
