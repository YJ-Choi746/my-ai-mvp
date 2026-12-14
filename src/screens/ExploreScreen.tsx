import { useRef, useState, type PointerEvent } from 'react'
import { IconPin } from '../components/Icons'
import { StreetMap } from '../components/StreetMap'
import { LISTINGS } from '../mocks/listings'
import { ListingModal } from './ListingModal'

/**
 * 매물 탐색 (Figma D1-2 매물 검색 - 지도 249:1437)
 * 지도는 바깥 지도 서비스를 부르지 않고 SVG 그림(StreetMap)으로 흉내 낸다. 주소·건물명은 시연용 값.
 * 아래 목록 시트는 손잡이를 끌어내리거나 누르면 접혀 지도를 크게 볼 수 있다.
 * 매물 카드를 누르면 매물 상세 카드가 뜨고, [이 매물 진단하기] 로 그 주소 진단을 준비한다.
 */
export function ExploreScreen({ onPick, onSearch }: { onPick: (addressId: string) => void; onSearch: () => void }) {
  const [selected, setSelected] = useState(LISTINGS[0]?.id ?? null)
  const [detail, setDetail] = useState<string | null>(null)
  const [mapOpen, setMapOpen] = useState(false)
  const dragFrom = useRef<number | null>(null)
  const dragged = useRef(false)
  const current = LISTINGS.find((a) => a.id === selected)
  const detailAddr = LISTINGS.find((a) => a.id === detail)

  // 손잡이 끌기: 아래로 40px 넘게 → 지도 크게, 위로 → 목록 펼치기 (짧게 누르면 토글)
  const onDown = (e: PointerEvent) => {
    dragFrom.current = e.clientY
    ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
  }
  const onUp = (e: PointerEvent) => {
    if (dragFrom.current === null) return
    const dy = e.clientY - dragFrom.current
    dragFrom.current = null
    if (Math.abs(dy) <= 40) return
    dragged.current = true
    setMapOpen(dy > 0)
  }

  return (
    <div className={`explore${mapOpen ? ' explore--map' : ''}`}>
      <div className="explore__hero">
        <StreetMap
          pins={LISTINGS}
          selected={selected}
          onSelect={(id) => {
            setSelected(id)
            if (mapOpen) setDetail(id)
          }}
        />
        <header className="explore__top">
          <h1 className="headline">매물 탐색</h1>
          <button type="button" className="explore__search" onClick={onSearch}>
            <IconPin />
            <span>{current?.road ?? '주소를 검색해 보세요'}</span>
          </button>
        </header>
      </div>

      <main className="explore__sheet">
        <button
          type="button"
          className="explore__handle"
          aria-expanded={!mapOpen}
          aria-controls="explore-list"
          aria-label={mapOpen ? '매물 목록 펼치기' : '목록 내리고 지도 크게 보기'}
          onPointerDown={onDown}
          onPointerUp={onUp}
          onClick={() => {
            // 끌기로 이미 바뀐 경우가 아니면(키보드·짧은 탭) 토글
            if (dragged.current) dragged.current = false
            else setMapOpen((v) => !v)
          }}
        >
          <span className="explore__grip" aria-hidden="true" />
          <span className="explore__count">주변 매물 {LISTINGS.length}개</span>
        </button>
        <ul id="explore-list" className="explore__list" aria-label="주변 매물" hidden={mapOpen}>
          {LISTINGS.map((a) => (
            <li key={a.id}>
              <button
                type="button"
                className="listing"
                aria-pressed={a.id === selected}
                onClick={() => {
                  setSelected(a.id)
                  setDetail(a.id)
                }}
              >
                <span className="listing__photo" aria-hidden="true" />
                <span className="listing__text">
                  <strong>{a.road}</strong>
                  <span>
                    {a.buildingName} | {a.district}
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </main>

      {detailAddr && (
        <ListingModal
          address={detailAddr}
          onClose={() => setDetail(null)}
          onDiagnose={() => {
            setDetail(null)
            onPick(detailAddr.id)
          }}
        />
      )}
    </div>
  )
}
