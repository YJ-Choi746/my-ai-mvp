import { useState } from 'react'
import { IconPin } from '../components/Icons'
import { StreetMap } from '../components/StreetMap'
import { ADDRESSES } from '../mocks/addresses'

/**
 * 매물 탐색 (Figma D1-2 매물 검색 - 지도 249:1437)
 * 지도는 바깥 지도 서비스를 부르지 않고 SVG 그림(StreetMap)으로 흉내 낸다. 주소·건물명은 시연용 값.
 * 카드를 누르면 고르고, 고른 카드를 한 번 더 누르면 그 주소로 진단을 시작한다.
 */
const LISTINGS = ADDRESSES.filter((a) => a.inBeta)
export function ExploreScreen({ onPick, onSearch }: { onPick: (addressId: string) => void; onSearch: () => void }) {
  const [selected, setSelected] = useState(LISTINGS[0]?.id ?? null)
  const current = LISTINGS.find((a) => a.id === selected)

  return (
    <>
      <div className="explore__hero">
        <StreetMap pins={LISTINGS} selected={selected} onSelect={setSelected} />
        <header className="explore__top">
          <h1 className="headline">매물 탐색</h1>
          <button type="button" className="explore__search" onClick={onSearch}>
            <IconPin />
            <span>{current?.road ?? '주소를 검색해 보세요'}</span>
          </button>
        </header>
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
