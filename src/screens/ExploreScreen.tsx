import { useState } from 'react'
import { IconPin } from '../components/Icons'
import { ADDRESSES } from '../mocks/addresses'

/**
 * 매물 탐색 (Figma D1-2 매물 검색 - 지도 249:1437)
 * 지도는 바깥 지도 서비스를 부르지 않고 그림으로 흉내 낸다. 주소·건물명은 시연용 값.
 * 카드를 누르면 고르고, 고른 카드를 한 번 더 누르면 그 주소로 진단을 시작한다.
 */
const LISTINGS = ADDRESSES.filter((a) => a.inBeta)
/** 지도 위 핀 위치 (%) */
const PIN_POS = [
  { left: 52, top: 40 },
  { left: 38, top: 62 },
  { left: 70, top: 58 },
  { left: 24, top: 36 },
  { left: 62, top: 26 },
]

export function ExploreScreen({ onPick, onSearch }: { onPick: (addressId: string) => void; onSearch: () => void }) {
  const [selected, setSelected] = useState(LISTINGS[0]?.id ?? null)
  const current = LISTINGS.find((a) => a.id === selected)

  return (
    <>
      <header className="explore__top">
        <h1 className="headline">매물 탐색</h1>
        <button type="button" className="explore__search" onClick={onSearch}>
          <IconPin />
          <span>{current?.road ?? '주소를 검색해 보세요'}</span>
        </button>
      </header>

      <div className="explore__map" aria-hidden="true">
        <svg className="explore__roads" viewBox="0 0 390 420" preserveAspectRatio="none">
          <path d="M-10 120 L400 40 M-10 300 L400 210 M60 -10 L160 430 M250 -10 L330 430 M-10 200 C120 180 200 260 400 330" />
          <path className="thin" d="M20 40 L120 160 M200 90 L300 160 M100 330 L220 260 M300 260 L380 380 M10 380 L90 300" />
          <rect x="170" y="150" width="40" height="28" rx="4" />
          <rect x="40" y="250" width="26" height="22" rx="3" transform="rotate(30 53 261)" />
          <rect x="280" y="300" width="22" height="20" rx="3" transform="rotate(-25 291 310)" />
        </svg>
        {LISTINGS.map((a, i) => (
          <span
            key={a.id}
            className={`explore__pin${a.id === selected ? ' is-on' : ''}`}
            style={{ left: `${PIN_POS[i % PIN_POS.length].left}%`, top: `${PIN_POS[i % PIN_POS.length].top}%` }}
          />
        ))}
      </div>

      <main className="explore__sheet">
        <span className="explore__grip" aria-hidden="true" />
        <ul className="explore__list" aria-label="주변 매물">
          {LISTINGS.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className="listing"
                aria-pressed={a.id === selected}
                onClick={() => (a.id === selected ? onPick(a.id) : setSelected(a.id))}
              >
                <span className="listing__photo" aria-hidden="true" />
                <span className="listing__text">
                  <strong>{a.road}</strong>
                  <span>
                    {a.buildingName} | {a.district}
                  </span>
                  {a.id === selected && <span className="listing__hint">한 번 더 누르면 진단을 시작해요</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
