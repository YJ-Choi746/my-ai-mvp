import { useId, useMemo, useState } from 'react'
import { IconPin, IconSearch } from '../components/Icons'
import { Notice, SheetScreen } from '../components/Layout'
import { ActionButton } from '../components/States'
import { BETA_DISTRICTS, getAddress, searchAddresses } from '../mocks/addresses'
import { isDraftReady, useDemo } from '../state/DemoContext'

/**
 * 주소 선택 (address-input 요구사항 "주소는 검색 목록에서 골라야 함", "검색 결과 없음 안내",
 * "베타 지역 밖 주소 안내", "진단 시작 버튼 중복 방지")
 * Figma 와이어프레임 05 주소 선택 4:239, Hi-fi D1-2-1 주소 검색 결과 249:2102 참고.
 */
export const NOT_FOUND_TEXT = '주소를 찾지 못했어요. 도로명이나 지번으로 다시 검색해 주세요.'
export const OUT_OF_BETA_TEXT = `지금은 서울 ${BETA_DISTRICTS.join('·')}만 진단할 수 있어요.`

export function AddressScreen({
  onBack,
  onStart,
  starting,
}: {
  onBack: () => void
  onStart: () => void
  /** 진단 시작 처리 중 (중복 클릭 방지) */
  starting: boolean
}) {
  const { draft, setDraft } = useDemo()
  const selected = draft.addressId ? getAddress(draft.addressId) : undefined
  // 예시 데이터로 주소가 이미 골라져 있으면 그 건물명을 검색어로 보여 준다
  const [query, setQuery] = useState(selected?.buildingName ?? '')
  const [touched, setTouched] = useState(false)
  const results = useMemo(() => searchAddresses(query), [query])
  const listId = useId()

  const onType = (v: string) => {
    setQuery(v)
    setTouched(true)
    // 글자를 바꾸면 고른 주소는 풀린다 → 목록에서 다시 골라야 진행
    if (draft.addressId) setDraft({ addressId: null })
  }

  const showList = touched && query.trim() !== '' && !selected

  return (
    <SheetScreen
      title="주소 확인"
      subtitle={`${draft.dealType} · ${draft.buildingType ?? '건물 유형 미선택'} · 최대 ${draft.budgetEok}억 원`}
      onBack={onBack}
      footer={
        <ActionButton
          disabled={!isDraftReady(draft)}
          pending={starting}
          pendingLabel="진단을 시작하는 중"
          onClick={onStart}
        >
          무료 진단 받기
        </ActionButton>
      }
    >
      <div className="field">
        <label className="field__label" htmlFor="addr">
          진단할 건물 주소
        </label>
        <div className="search">
          <IconSearch />
          <input
            id="addr"
            type="search"
            inputMode="search"
            autoComplete="off"
            placeholder="도로명, 지번, 건물명으로 검색"
            value={query}
            onChange={(e) => onType(e.target.value)}
            aria-controls={showList ? listId : undefined}
          />
        </div>
        <p className="caption" style={{ margin: 0 }}>
          예) 서교동, 와우산로 120, 성수 공방빌딩
        </p>
      </div>

      {showList &&
        (results.length > 0 ? (
          <ul className="results" id={listId} aria-label="주소 검색 결과">
            {results.map((a) => (
              <li key={a.id}>
                <button
                  type="button"
                  className="result"
                  onClick={() => {
                    setDraft({ addressId: a.id })
                    setQuery(a.buildingName)
                  }}
                >
                  <strong>{a.road}</strong>
                  <span className="caption">
                    지번 {a.jibun} · {a.buildingName}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="error-text" role="status">
            <span aria-hidden="true">⚠</span>
            <span>{NOT_FOUND_TEXT}</span>
          </p>
        ))}

      {selected && (
        <section className="card card--group picked" aria-label="선택한 주소">
          <span className="picked__icon">
            <IconPin />
          </span>
          <div style={{ flex: 1 }}>
            <strong>{selected.road}</strong>
            <p className="text-secondary" style={{ margin: 0 }}>
              {selected.buildingName} · 지번 {selected.jibun}
            </p>
            <p className="caption" style={{ margin: '4px 0 0' }}>
              도로명 · 건물명을 확인해 주세요
            </p>
          </div>
          <button
            type="button"
            className="btn btn--ghost"
            onClick={() => {
              setDraft({ addressId: null })
              setTouched(true)
            }}
          >
            다시 찾기
          </button>
        </section>
      )}

      {selected && !selected.inBeta && <Notice>{OUT_OF_BETA_TEXT}</Notice>}
    </SheetScreen>
  )
}
