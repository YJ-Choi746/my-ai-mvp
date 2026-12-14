/**
 * 매물 탐색 지도 그림 (Figma D1-2 249:1437 의 회색 선 지도 흉내).
 * 바깥 지도 서비스·이미지를 부르지 않고 SVG 로만 그린다.
 * 길은 회색 테두리 위에 흰 길을 겹쳐 그려 두 줄 테두리처럼 보인다.
 */

/** 지도 위 핀 자리 (viewBox 390×470 기준) */
export const PIN_SPOTS = [
  { x: 202, y: 214 },
  { x: 149, y: 316 },
  { x: 282, y: 300 },
  { x: 92, y: 228 },
  { x: 318, y: 190 },
]

const MAIN_ROADS =
  'M-200 40 H620 M-200 175 H620 M-200 300 H620 M-200 430 H620 M-40 -220 V720 M110 -220 V720 M260 -220 V720 M400 -220 V720'
const SMALL_ROADS =
  'M-200 105 H110 M260 240 H620 M110 365 H400 M185 -220 V175 M330 300 V720 M40 175 V430 M-200 520 C-40 500 60 560 200 520 S420 470 620 500'

function Pin({ x, y, on, onClick }: { x: number; y: number; on: boolean; onClick: () => void }) {
  return (
    <g className={`map-pin${on ? ' is-on' : ''}`} transform={`translate(${x} ${y}) scale(0.82)`} onClick={onClick}>
      <path d="M0 6C0 6-14-6.5-14-16.5A14 14 0 0 1 14-16.5C14-6.5 0 6 0 6Z" />
      <circle cx="0" cy="-16" r="5" />
    </g>
  )
}

export function StreetMap({
  pins,
  selected,
  onSelect,
}: {
  pins: { id: string }[]
  selected: string | null
  onSelect: (id: string) => void
}) {
  return (
    <svg className="street-map" viewBox="0 0 390 470" preserveAspectRatio="xMidYMin slice" aria-hidden="true">
      <rect className="street-map__ground" width="390" height="470" />
      <g transform="rotate(-38 195 235)">
        <path className="street-map__edge street-map__edge--main" d={MAIN_ROADS} />
        <path className="street-map__edge" d={SMALL_ROADS} />
        <path className="street-map__road street-map__road--main" d={MAIN_ROADS} />
        <path className="street-map__road" d={SMALL_ROADS} />
        <g className="street-map__bldg">
          <rect x="128" y="200" width="18" height="18" rx="2" />
          <rect x="150" y="318" width="16" height="16" rx="2" />
          <rect x="20" y="330" width="18" height="15" rx="2" />
          <rect x="300" y="120" width="16" height="14" rx="2" />
          <rect x="60" y="20" width="18" height="18" rx="2" />
          <rect x="300" y="380" width="15" height="15" rx="2" />
        </g>
        <g className="street-map__label">
          <text x="140" y="168">street name</text>
          <text x="300" y="293">street name</text>
          <text x="-20" y="423">street name</text>
        </g>
      </g>
      <path className="street-map__artery" d="M352 -10 C356 60 362 120 372 170 S392 230 398 260" />
      {pins.map((p, i) => {
        const s = PIN_SPOTS[i % PIN_SPOTS.length]
        return <Pin key={p.id} x={s.x} y={s.y} on={p.id === selected} onClick={() => onSelect(p.id)} />
      })}
    </svg>
  )
}
