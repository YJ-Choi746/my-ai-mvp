import { useEffect, useRef, type ReactNode } from 'react'
import { IconHome, IconSearch, IconSettings, IconUserPlus } from './Icons'

export type NavTab = 'explore' | 'mine' | 'experts' | 'settings'

const ITEMS: { id: NavTab; label: string; icon: ReactNode }[] = [
  { id: 'explore', label: '매물 탐색', icon: <IconSearch /> },
  { id: 'mine', label: '내 매물', icon: <IconHome /> },
  { id: 'experts', label: '전문가 찾기', icon: <IconUserPlus /> },
  { id: 'settings', label: '설정', icon: <IconSettings /> },
]

export const NAV_SOON = '준비 중이에요'

/**
 * 하단 메뉴바 (Figma 하단 탐색 249:977). 지금 탭은 aria-current="page".
 * 앱 전체의 짧은 안내 토스트("준비 중이에요", "저장했어요")도 메뉴바 바로 위에 띄운다.
 * 리포트 하단 고정 고지가 메뉴바 바로 위에 붙도록 높이를 --nav-h 로 알려 준다.
 */
export function BottomNav({
  active,
  onSelect,
  toast,
}: {
  active: NavTab
  onSelect: (t: NavTab) => void
  toast: { id: number; text: string } | null
}) {
  const ref = useRef<HTMLElement>(null)

  useEffect(() => {
    const el = ref.current
    const app = el?.closest<HTMLElement>('.app')
    if (!el || !app) return
    const set = () => app.style.setProperty('--nav-h', `${el.offsetHeight}px`)
    set()
    if (typeof ResizeObserver === 'undefined') return () => app.style.removeProperty('--nav-h')
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => {
      ro.disconnect()
      app.style.removeProperty('--nav-h')
    }
  }, [])

  return (
    <nav ref={ref} className="tabbar" aria-label="주요 메뉴">
      {ITEMS.map((it) => (
        <button
          key={it.id}
          type="button"
          className="tabbar__item"
          aria-current={active === it.id ? 'page' : undefined}
          onClick={() => onSelect(it.id)}
        >
          <span className="tabbar__icon" aria-hidden="true">
            {it.icon}
          </span>
          <span className="tabbar__label">{it.label}</span>
        </button>
      ))}
      {toast ? (
        <div key={toast.id} className="tabbar__toast-slot" role="status">
          <p className="toast">{toast.text}</p>
        </div>
      ) : null}
    </nav>
  )
}
