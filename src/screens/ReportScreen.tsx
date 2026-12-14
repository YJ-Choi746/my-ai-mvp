import { useCallback, useEffect, useId, useMemo, useState } from 'react'
import { IconCopy } from '../components/Icons'
import { ActionButton } from '../components/States'
import { reloadRiskItem } from '../mocks/diagnose'
import { NOTIFY_CARD_TEXT, NOTIFY_CARD_TITLE, NOTIFY_CTA } from '../notify/rules'
import type { Address, BuildingType, Comp, DiagnosisResult, RiskItem, Source } from '../mocks/types'
import type { QuestionEntry } from './QuestionScreen'
import {
  AI_FAIL_CAUSE,
  AI_FAIL_TEXT,
  CONFIDENCE_TEXT,
  COPY_DONE,
  COPY_FAIL,
  DISCLAIMER,
  TEMPLATE_NOTE,
  TOAST_MS,
  LOAD_FAILED_TEXT,
  MANAGER_GUIDE,
  RANGE_NOTE,
  SHORTAGE_NOT_SAFE,
  SHORTAGE_REASON,
  SIGNALS,
  SIGNAL_TEXT,
  SIMILAR_NOTE,
  buildReportView,
  formatAsOf,
  formatDistance,
  formatEok,
} from '../report/view'

/**
 * 진단 리포트 (diagnosis-report 요구사항: 완료 라벨 · 종합 신호등 · 리스크 항목과 출처 ·
 * 참고 시세는 범위와 비교 거래 3건으로만 · 질문 3가지 · 참고 정보 고지 · 다음 행동 · AI 설명 실패 Fallback)
 * Figma Hi-fi D0-3 249:1187 구성. Figma 에 없는 출처 라벨·비교 거래·근거 보기·고지를 추가함.
 * AI 3장면 ② 결과: 신뢰도 배지 + 핵심 3줄 요약 · 질문 복사 + 2초 토스트 · 하단 고지 고정
 * AI 3장면 ③ 오류: 원인 안내 + [다시 시도] + 기본 템플릿 보기 / 전문가에게 묻기
 * 제외: 매물 저장(Change 7), 공유(Change 6)
 */
export function ReportScreen({
  result,
  address,
  buildingType,
  dealType,
  onRegenerate,
  regenerating,
  onAnotherAddress,
  onAsk,
  notify,
  onNotify,
  saved,
  onSave,
}: {
  result: DiagnosisResult
  address: Address
  buildingType: BuildingType | null
  dealType: string
  onRegenerate: () => void
  regenerating: boolean
  onAnotherAddress: () => void
  /** 질문 화면 열기 (미확인 항목 · 매니저 버튼 · 전문가 상담) */
  onAsk: (entry: QuestionEntry) => void
  /** 결과 알림톡 상태 (result-notification) */
  notify: { status: 'sent' | 'inbox'; maskedPhone: string } | null
  /** 신청 화면 또는 (보냈으면) 결과·알림함 열기 */
  onNotify: () => void
  /** 내 계정에 저장했는지 (Figma 리포트 하단 [내 계정에 매물 저장]) */
  saved: boolean
  onSave: () => void
}) {
  // [다시 불러오기] 로 성공한 리스크 항목 (data-shortage "일부 자료를 못 불러온 항목")
  const [reloaded, setReloaded] = useState<Record<string, RiskItem>>({})
  const [reloading, setReloading] = useState<Record<string, boolean>>({})
  const merged = useMemo(
    () => ({ ...result, riskItems: result.riskItems.map((r) => reloaded[r.id] ?? r) }),
    [result, reloaded],
  )
  const v = useMemo(() => buildReportView(merged), [merged])
  // AI 실패 때 대체 수단: 기본 템플릿(규칙 요약) 펼치기
  const [showTemplate, setShowTemplate] = useState(false)
  // 질문 복사 완료 토스트 (2초)
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null)
  useEffect(() => {
    if (!toast) return
    const t = setTimeout(() => setToast(null), TOAST_MS)
    return () => clearTimeout(t)
  }, [toast])
  const copy = async (text: string) => {
    const ok = await copyText(text)
    setToast({ text: ok ? COPY_DONE : COPY_FAIL, key: Date.now() })
  }

  const reload = useCallback(
    async (itemId: string) => {
      if (reloading[itemId]) return
      setReloading((s) => ({ ...s, [itemId]: true }))
      try {
        const item = await reloadRiskItem(address.id, itemId)
        setReloaded((s) => ({ ...s, [itemId]: item }))
      } finally {
        setReloading((s) => ({ ...s, [itemId]: false }))
      }
    },
    [address.id, reloading],
  )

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
          <div className="sum-head">
            <h2 id="sum-title" className="report__h2">
              종합 판단 <span className={`signal signal--${v.signal}`}>{SIGNAL_TEXT[v.signal]}</span>
            </h2>
            <span className={`confidence confidence--${v.confidence}`}>{CONFIDENCE_TEXT[v.confidence]}</span>
          </div>
          <p className="caption" style={{ margin: 0 }}>
            {v.confidenceReason}
          </p>
          <ul className="signal-row" aria-label="신호등 등급">
            {v.signal === 'hold' && (
              <li className="signal signal--hold" aria-current="true">
                {SIGNAL_TEXT.hold}
              </li>
            )}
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
          {v.shortage && (
            <div className="shortage-reason">
              <p className="report__summary">
                <strong>{SHORTAGE_REASON}</strong>
              </p>
              <p className="text-secondary" style={{ margin: 0 }}>
                {SHORTAGE_NOT_SAFE}
              </p>
            </div>
          )}
          {(v.shortage || v.summary) && <KeyPoints points={v.keyPoints} />}
          {v.shortage ? null : v.summary ? (
            <p className="report__summary ai-note">
              <span className="ai-note__label">AI 설명</span>
              {v.summary}
            </p>
          ) : (
            <div className="fallback" role="alert">
              <p className="error-text">
                <span aria-hidden="true">⚠</span>
                <span>{AI_FAIL_TEXT}</span>
              </p>
              <p className="text-secondary" style={{ margin: 0 }}>
                {AI_FAIL_CAUSE}
              </p>
              <p className="report__summary">규칙 결과: {v.ruleSummary}</p>
              <ActionButton onClick={onRegenerate} pending={regenerating} pendingLabel="다시 시도하는 중">
                다시 시도
              </ActionButton>
              <div className="report__actions">
                <ActionButton
                  variant="secondary"
                  aria-expanded={showTemplate}
                  onClick={() => setShowTemplate((x) => !x)}
                >
                  {showTemplate ? '템플릿 닫기' : '기본 템플릿 보기'}
                </ActionButton>
                <ActionButton variant="secondary" onClick={() => onAsk({ label: null, type: null })}>
                  전문가에게 묻기
                </ActionButton>
              </div>
              {showTemplate && (
                <div className="template">
                  <p className="caption" style={{ margin: 0 }}>
                    {TEMPLATE_NOTE}
                  </p>
                  <KeyPoints points={v.keyPoints} />
                </div>
              )}
            </div>
          )}
        </section>

        {/* 지금 확인할 수 없는 항목 (데이터 부족) */}
        {v.shortage && (
          <section className="card card--group report__section" aria-labelledby="na-title">
            <h2 id="na-title" className="report__h2">
              지금 확인할 수 없는 항목
            </h2>
            <ul className="bullets">
              {v.unavailable.map((u) => (
                <li key={u}>{u}</li>
              ))}
            </ul>
          </section>
        )}

        {/* 리스크 항목 — 다른 상자와 같은 회색 카드 + 흰 줄 */}
        <section className="card card--group report__section" aria-labelledby="risk-title">
          <h2 id="risk-title" className="report__h2">
            리스크 항목
          </h2>
          <ul className="risk-list">
            {v.risks.map((r) => (
              <RiskRow
                key={r.id}
                label={r.label}
                signal={r.signal}
                summary={r.summary}
                sources={r.sources}
                loadFailed={r.loadFailed === true}
                reloading={reloading[r.id] === true}
                onReload={() => void reload(r.id)}
              />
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
                <CompItem key={c.id} comp={c} kind="comp" />
              ))}
            </ol>
          </section>
        )}

        {/* 비슷한 건물 3곳 → 그 아래 선택형 매니저 요청 (Day 08 UT 개선 #2 배치) */}
        {v.shortage && v.similar.length > 0 && (
          <section className="card card--group report__section" aria-labelledby="sim-title">
            <h2 id="sim-title" className="report__h2">
              비슷한 건물 {v.similar.length}곳의 거래
            </h2>
            <p className="caption" style={{ margin: 0 }}>
              {SIMILAR_NOTE}
            </p>
            <ol className="comps" aria-label="비슷한 건물 거래">
              {v.similar.map((c) => (
                <CompItem key={c.id} comp={c} kind="similar" />
              ))}
            </ol>
          </section>
        )}
        {v.shortage && (
          <section className="report__section manager" aria-label="매니저에게 물어보기">
            <p className="text-secondary" style={{ margin: 0 }}>
              {MANAGER_GUIDE}
            </p>
            <ActionButton variant="secondary" onClick={() => onAsk({ label: null, type: '데이터' })}>
              매니저에게 무료로 물어보기
            </ActionButton>
          </section>
        )}

        {/* 상담에서 확인할 질문 */}
        <section className="card card--group report__section" aria-labelledby="q-title">
          <div className="section-head">
            <h2 id="q-title" className="report__h2">
              상담에서 확인할 질문 {v.questions.length}가지
            </h2>
            <button
              type="button"
              className="copy-btn"
              aria-label={`질문 ${v.questions.length}가지 모두 복사`}
              onClick={() => void copy(v.questions.map((q, i) => `${i + 1}. ${q}`).join('\n'))}
            >
              <IconCopy />
              <span aria-hidden="true">복사</span>
            </button>
          </div>
          <ol className="questions">
            {v.questions.map((q) => (
              <li key={q}>{q}</li>
            ))}
          </ol>
        </section>

        {/* 결과 알림톡 (US-07) */}
        <section className="card card--group report__section notify-card" aria-labelledby="notify-title">
          <h2 id="notify-title" className="report__h2">
            {NOTIFY_CARD_TITLE}
          </h2>
          {notify ? (
            <p className="text-secondary" style={{ margin: 0 }}>
              {notify.status === 'sent'
                ? `보냄 · ${notify.maskedPhone}`
                : `알림톡을 보내지 못해 사이트 알림함에 저장했어요 · ${notify.maskedPhone}`}
            </p>
          ) : (
            <p className="text-secondary" style={{ margin: 0 }}>
              {NOTIFY_CARD_TEXT}
            </p>
          )}
          <ActionButton variant="secondary" className="btn--compact" onClick={onNotify}>
            {notify ? (notify.status === 'sent' ? '메시지 다시 보기' : '알림함 보기') : NOTIFY_CTA}
          </ActionButton>
        </section>

        {/* 이 진단이 모르는 것 — 고지 위 (US-04) */}
        {result.unknowns.length > 0 && (
          <section className="card card--group report__section" aria-labelledby="unknown-title">
            <h2 id="unknown-title" className="report__h2">
              이 진단이 모르는 것
            </h2>
            <ul className="risk-list" aria-label="이 진단이 모르는 것">
              {result.unknowns.map((u) => (
                <li key={u.id} className="risk unknown">
                  <strong>{u.label}</strong>
                  <p className="risk__summary text-secondary">{u.reason}</p>
                  <ActionButton
                    variant="secondary"
                    className="btn--compact"
                    onClick={() => onAsk({ label: u.label, type: u.suggestedType })}
                  >
                    전문가에게 질문
                  </ActionButton>
                </li>
              ))}
            </ul>
          </section>
        )}

        <footer className="report__foot">
          <p className="caption" style={{ margin: 0 }}>
            출처: {v.sourcesUsed.map((s) => s.name).join(' · ')}
          </p>
        </footer>

        <div className="sheet__footer report__footer">
          <div className="report__actions">
            <ActionButton variant="secondary" disabled={saved} onClick={onSave}>
              {saved ? '저장한 매물' : '내 계정에 매물 저장'}
            </ActionButton>
            <ActionButton onClick={() => onAsk({ label: null, type: null })}>전문가 상담</ActionButton>
          </div>
          <ActionButton variant="ghost" onClick={onAnotherAddress}>
            다른 건물 진단하기
          </ActionButton>
        </div>

        {/* 하단 고정: 참고 정보 고지 + 토스트 */}
        <div className="report__dock">
          {toast && (
            <p key={toast.key} className="toast" role="status" aria-live="polite">
              {toast.text}
            </p>
          )}
          <p className="disclaimer">{DISCLAIMER}</p>
        </div>
      </main>
    </>
  )
}

/** 핵심 3줄 요약 */
function KeyPoints({ points }: { points: string[] }) {
  return (
    <ol className="key-points" aria-label="핵심 3줄 요약">
      {points.map((p) => (
        // 시세 줄은 참고 시세 범위와 같은 값 (단일 추정가 아님)
        <li key={p} data-price={p.startsWith('참고 시세:') ? 'range' : undefined}>
          {p}
        </li>
      ))}
    </ol>
  )
}

/** 클립보드에 복사. 막혀 있으면 숨은 입력란으로 한 번 더 시도 */
async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    try {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.setAttribute('readonly', '')
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      const ok = document.execCommand('copy')
      ta.remove()
      return ok
    } catch {
      return false
    }
  }
}

function CompItem({ comp: c, kind }: { comp: Comp & { sources: Source[] }; kind: 'comp' | 'similar' }) {
  return (
    <li className="comp" data-price={kind}>
      <div className="comp__main">
        <strong>{formatEok(c.amount)}</strong>
        <span className="text-secondary">
          {c.buildingType} · {formatAsOf(c.dealDate)} 거래 · {formatDistance(c.distanceM)} 거리
        </span>
      </div>
      <span className="caption">출처: {c.sources.map((s) => s.name).join(', ')}</span>
    </li>
  )
}

function RiskRow({
  label,
  signal,
  summary,
  sources,
  loadFailed,
  reloading,
  onReload,
}: {
  label: string
  signal: DiagnosisResult['signal']
  summary: string
  sources: Source[]
  loadFailed: boolean
  reloading: boolean
  onReload: () => void
}) {
  const [open, setOpen] = useState(false)
  const id = useId()
  if (loadFailed) {
    return (
      <li className="risk">
        <div className="risk__head">
          <strong>{label}</strong>
          <span className="signal signal--hold">○ 확인 불가</span>
        </div>
        <p className="error-text risk__summary">
          <span aria-hidden="true">⚠</span>
          <span>{LOAD_FAILED_TEXT}</span>
        </p>
        <ActionButton variant="secondary" onClick={onReload} pending={reloading} pendingLabel="불러오는 중">
          다시 불러오기
        </ActionButton>
      </li>
    )
  }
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
