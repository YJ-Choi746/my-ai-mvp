import { Modal } from '../components/Modal'
import { getListingInfo } from '../mocks/listings'
import type { Address } from '../mocks/types'

/** 매물 상세 카드 (Figma 매물 상세) — 매물 탐색 · 데이터 부족 추천 매물에서 연다 */
export function ListingModal({
  address,
  onClose,
  onDiagnose,
}: {
  address: Address
  onClose: () => void
  onDiagnose: () => void
}) {
  const info = getListingInfo(address.id)
  return (
    <Modal labelledBy="listing-title" onClose={onClose}>
      <div className="listing-detail">
        <div className="listing-detail__head">
          <span className="listing__photo listing__photo--lg" aria-hidden="true" />
          <div>
            <h2 id="listing-title" className="listing-detail__title">
              {address.road}
            </h2>
            {info && (
              <p className="listing-detail__sub">
                {info.kind} | {info.age} | {info.floors}
              </p>
            )}
          </div>
        </div>
        {info && (
          <>
            <ul className="listing-detail__chips" aria-label="매물 요약">
              {[info.kind, info.area, info.parking, info.floor, info.fee, info.elevator].map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
            <h3 className="listing-detail__h3">상세정보</h3>
            <dl className="listing-detail__rows">
              {(
                [
                  ['가격', info.price],
                  ['시세', info.lastDeal],
                  ['건물', info.building],
                  ['학군', info.school],
                  ['교통', info.transit],
                ] as const
              ).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <p className="caption" style={{ margin: 0 }}>
              시연용 예시 매물이에요. 가격·시세는 실제 값이 아니에요.
            </p>
          </>
        )}
        <button type="button" className="btn btn--primary" onClick={onDiagnose}>
          이 매물 진단하기
        </button>
      </div>
    </Modal>
  )
}
