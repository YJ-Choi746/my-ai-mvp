import { useId, useMemo, useState } from 'react'
import { Notice } from '../components/Layout'
import { ActionButton } from '../components/States'
import type { Address, BuildingType, DiagnosisResult, Source } from '../mocks/types'
import {
  AI_FAIL_TEXT,
  DISCLAIMER,
  RANGE_NOTE,
  SIGNALS,
  SIGNAL_TEXT,
  buildReportView,
  formatAsOf,
  formatDistance,
  formatEok,
} from '../report/view'

/**
 * 진단 리포트 (diagnosis-report 요구사항: 완료 라벨 · 종합 신호등 · 리스크 항목과 출처 ·
 * 참고 시세는 범위와 비교 거래 3건으로만 · 질문 3가지 · 참고 정보 고지 · 다음 행동 · AI 설명 실패 Fallback)
 * Figma Hi-fi D0-3 249:1187 구성. Figma 에 없는 출처 라벨·비교 거래·근거 보기·고지를 추가함.
 * 제외: 매물 저장(Change 7), 이 진단이 모르는 것(Change 5), 공유(Change 6)
 */
export const CONSULT_NOTICE = '전문가 상담은 곧 열려요.'

export function ReportScreen({
  result,
  address,
  buildingType,
  dealType,
  onRegenerate,
  regenerating,
  onAnotherAddress,
}: {
  result: DiagnosisResult
  address: Address
  buildingType: BuildingType | null
  dealType: string
  onRegenerate: () => void
  regenerating: boolean
  onAnotherAddress: () => void
}) {
  const v = useMemo(() => buildReportView(result), [result])
  const [consultNotice, setConsultNotice] = useState(false)

  return (
    <>
      <header className="app__top">
        <p className="report-label">
          진단 완료 · 출처 {v.sourcesUsed.length}건 · 기준일 {v.asOfLabel}
        </p>
        <h1 className="title" style={{ marginTop: 12 }}>
          진단 리포트
        </h1>
        <p className="report-address">
          <strong>
            {buildingType} · {address.road}
          </strong>
          <span className="on-yellow-sub">
            {address.buildingName} · {dealType}
          </span>
        </p>
      </header>

      <main className="app__sheet report">
        {/* 종합 신호등 + 요약 */}
        <section className="card card--group report__section" aria-labelledby="sum-title">
          <h2 id="sum-title" className="report__h2">
            종합 판단 <span className={`signal signal--${v.signal}`}>{SIGNAL_TEXT[v.signal]}</span>
          </h2>
          <ul className="signal-row" aria-label="신호등 등급">
            {SIGNALS.map((s) => {
              const current = s.key === v.signal
              return (
                <li
                  key={s.key}
                  className={`signal ${current ? `signal--${s.key}` : 'signal--off'}`}
                  aria-current={current ? 'true' : undefined}
                >
                  {s.symbol} {s.label}
                </li>
              )
            })}
          </ul>
          {v.summary ? (
            <p className="report__summary">{v.summary}</p>
          ) : (
            <div className="fallback" role="alert">
              <p className="error-text">
                <span aria-hidden="true">⚠</span>
                <span>{AI_FAIL_TEXT}</span>
              </p>
              <p className="report__summary">규칙 결과: {v.ruleSummary}</p>
              <ActionButton
                variant="secondary"
                onClick={onRegenerate}
                pending={regenerating}
                pendingLabel="다시 만드는 중"
              >
                설명 다시 만들기
              </ActionButton>
            </div>
          )}
        </section>

        {/* 리스크 항목 */}
        <section className="report__section" aria-labelledby="risk-title">
          <h2 id="risk-title" className="report__h2">
            리스크 항목
          </h2>
          <ul className="risk-list">
            {v.risks.map((r) => (
              <RiskRow key={r.id} label={r.label} signal={r.signal} summary={r.summary} sources={r.sources} />
            ))}
          </ul>
        </section>

        {/* 참고 시세 */}
        {v.priceRange && (
          <section className="card card--group report__section" aria-labelledby="price-title">
            <h2 id="price-title" className="report__h2">
              참고 시세
            </h2>
            <p className="price-range" data-price="range">
              {formatEok(v.priceRange.min).replace(' 원', '')} ~ {formatEok(v.priceRange.max)}
            </p>
            <p className="caption" style={{ margin: 0 }}>
              {RANGE_NOTE}
            </p>
            <h3 className="report__h3">비교 거래 {v.comps.length}건</h3>
            <ol className="comps" aria-label="비교 거래">
              {v.comps.map((c) => (
                <li key={c.id} className="comp" data-price="comp">
                  <div className="comp__main">
                    <strong>{formatEok(c.amount)}</strong>
                    <span className="text-secondary">
                      {c.buildingType} · {formatAsOf(c.dealDate)} 거래 · {formatDistance(c.distanceM)} 거리
                    </span>
                  </div>
                  <span className="caption">출처: {c.sources.map((s) => s.name).join(', ')}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        {/* 상담에서 확인할 질문 */}
        <section className="card card--group report__section" aria-labelledby="q-title">
          <h2 id="q-title" className="report__h2">
            상담에서 확인할 질문 3가지
          </h2>
          <ol className="questions">
            {v.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </section>

        <footer className="report__foot">
          <p className="caption" style={{ margin: 0 }}>
            출처: {v.sourcesUsed.map((s) => s.name).join(' · ')}
          </p>
          <p className="disclaimer">{DISCLAIMER}</p>
        </footer>

        {consultNotice && <Notice>{CONSULT_NOTICE}</Notice>}
        <div className="sheet__footer report__actions">
          <ActionButton variant="secondary" onClick={onAnotherAddress}>
            다른 건물 진단하기
          </ActionButton>
          <ActionButton onClick={() => setConsultNotice(true)}>전문가 상담</ActionButton>
        </div>
      </main>
    </>
  )
}

function RiskRow({
  label,
  signal,
  summary,
  sources,
}: {
  label: string
  signal: DiagnosisResult['signal']
  summary: string
  sources: Source[]
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  return (
    <li className="risk">
      <div className="risk__head">
        <strong>{label}</strong>
        <span className={`signal signal--${signal}`}>{SIGNAL_TEXT[signal]}</span>
      </div>
      <p className="risk__summary">{summary}</p>
      <button
        type="button"
        className="link-btn"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((o) => !o)}
      >
        {open ? '근거 닫기' : '근거 보기'}
      </button>
      {open && (
        <ul id={id} className="evidence" aria-label={`${label} 근거`}>
          {sources.map((s) => (
            <li key={s.id}>
              {s.name} · 기준일 {formatAsOf(s.asOf)}
            </li>
          ))}
        </ul>
      )}
    </li>
  )
}
