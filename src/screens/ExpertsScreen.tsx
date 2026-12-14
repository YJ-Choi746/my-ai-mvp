import { useState } from 'react'

/**
 * 전문가 찾기 (Figma D1-3 전문가 찾기 249:1093)
 * 전문가 상세·예약·결제(D1-3-2~5)는 다음 단계라 버튼은 "준비 중이에요" 토스트.
 * 전문가 이름·실적은 Figma 시안의 시연용 값.
 */
const FILTERS = ['강남구', '매매 계약', '예약 가능'] as const
const EXPERTS = [
  { name: '김민수 전문가', field: '전세 계약 · 권리관계 확인', stats: '상담 120건 · 후기 4.9 (48) · 공인중개사', price: '상담 300,000원' },
  { name: '이지현 전문가', field: '보증보험 · 계약 특약 점검', stats: '상담 86건 · 후기 4.8 (32) · 부동산권리분석사', price: '상담 300,000원' },
]

export function ExpertsScreen({ onSoon }: { onSoon: () => void }) {
  const [on, setOn] = useState<Set<string>>(new Set(FILTERS))
  const toggle = (f: string) =>
    setOn((cur) => {
      const next = new Set(cur)
      if (next.has(f)) next.delete(f)
      else next.add(f)
      return next
    })

  return (
    <>
      <header className="app__top">
        <h1 className="headline">전문가 찾기</h1>
        <p className="experts__lead">
          내 매물을 함께 확인할
          <br />
          전문가를 찾아보세요
        </p>
        <div className="experts__filters" role="group" aria-label="조건">
          {FILTERS.map((f) => (
            <button key={f} type="button" className="filter-chip" aria-pressed={on.has(f)} onClick={() => toggle(f)}>
              {f}
            </button>
          ))}
        </div>
      </header>
      <main className="app__sheet experts__sheet">
        <span className="explore__grip" aria-hidden="true" />
        <p className="caption experts__count">
          <strong>{EXPERTS.length}</strong>명의 프로필 · 거래 이력과 후기를 확인하세요.
        </p>
        <ul className="experts__list">
          {EXPERTS.map((e) => (
            <li key={e.name} className="card card--group expert">
              <div className="expert__head">
                <svg className="expert__icon" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6">
                  <circle cx="12" cy="8" r="3.5" />
                  <path d="M5 20c.6-3.8 3.4-5.8 7-5.8s6.4 2 7 5.8" />
                </svg>
                <div>
                  <h2 className="expert__name">{e.name}</h2>
                  <p className="expert__field">{e.field}</p>
                </div>
              </div>
              <p className="expert__stats">{e.stats}</p>
              <p className="expert__price">{e.price}</p>
              <button type="button" className="btn btn--secondary" onClick={onSoon}>
                프로필 및 예약 가능 시간 보기
              </button>
            </li>
          ))}
        </ul>
      </main>
    </>
  )
}
