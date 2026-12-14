/** 인라인 SVG 아이콘 (외부 아이콘 라이브러리·요청 없음). 모두 장식용이라 aria-hidden */

const base = {
  width: 24,
  height: 24,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
}

export const IconSearch = () => (
  <svg {...base}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </svg>
)

export const IconPin = () => (
  <svg {...base}>
    <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21Z" />
    <circle cx="12" cy="10" r="2.3" />
  </svg>
)

export const IconDoc = () => (
  <svg {...base}>
    <path d="M7 3h7l4 4v14H7z" />
    <path d="M14 3v4h4M9.5 12h5M9.5 15.5h5" />
  </svg>
)

export const IconBuilding = () => (
  <svg {...base} width={28} height={28}>
    <rect x="6" y="3" width="12" height="18" rx="1" />
    <path d="M9.5 7h1M13.5 7h1M9.5 10.5h1M13.5 10.5h1M9.5 14h1M13.5 14h1M11 21v-3h2v3" />
  </svg>
)

export const IconBack = () => (
  <svg {...base}>
    <path d="m15 5-7 7 7 7" />
  </svg>
)

export const IconInfo = () => (
  <svg {...base} width={18} height={18}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 11v5M12 8h.01" />
  </svg>
)

export const IconCopy = () => (
  <svg {...base} width={20} height={20}>
    <rect x="8.5" y="8.5" width="11" height="11" rx="2.5" />
    <path d="M15.5 8.5V6.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h2" />
  </svg>
)

/* 하단 메뉴바 아이콘 (Figma 하단 탐색 249:977) */
export const IconHome = () => (
  <svg {...base} width={22} height={22}>
    <path d="M4 10.5 12 4l8 6.5V20h-5v-5.5H9V20H4z" />
  </svg>
)

export const IconUserPlus = () => (
  <svg {...base} width={22} height={22}>
    <circle cx="10" cy="8" r="3.5" />
    <path d="M3.5 20c.6-3.6 3.2-5.5 6.5-5.5s5.9 1.9 6.5 5.5M18.5 8v6M15.5 11h6" />
  </svg>
)

export const IconSettings = () => (
  <svg {...base} width={22} height={22}>
    <circle cx="12" cy="12" r="3" />
    <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8" />
  </svg>
)
