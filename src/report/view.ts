import { MIN_COMPS } from '../mocks/scenarios'
import type { Comp, DiagnosisResult, RiskItem, Signal, Source } from '../mocks/types'

/**
 * 진단 결과 → 리포트 화면 데이터.
 * 가드레일 2 / NFR-04: 출처가 없거나 알 수 없는 출처를 가리키는 값은 화면에 넣지 않는다.
 */

export const SIGNALS: { key: Exclude<Signal, 'hold'>; symbol: string; label: string }[] = [
  { key: 'safe', symbol: '●', label: '양호' },
  { key: 'caution', symbol: '▲', label: '주의' },
  { key: 'danger', symbol: '■', label: '위험' },
]

export const SIGNAL_TEXT: Record<Signal, string> = {
  safe: '● 양호',
  caution: '▲ 주의',
  danger: '■ 위험',
  hold: '○ 판단 보류',
}

/** 리포트에 보여 줄 비교 거래 수 (US-02: 정확히 3건) */
export const COMPS_SHOWN = 3

export const DISCLAIMER = '이 리포트는 감정평가가 아닌 참고 정보예요. 가격은 공개된 거래를 바탕으로 한 범위예요.'
export const AI_FAIL_TEXT = '쉬운 설명을 만들지 못했어요. 원문 자료를 함께 보여 드려요.'
/** AI 3장면 ③: 친절한 원인 안내 */
export const AI_FAIL_CAUSE = 'AI 설명을 만드는 곳이 잠시 응답하지 않았어요. 신호등·리스크·시세는 공개 자료로 계산해 그대로 보여 드려요.'
export const TEMPLATE_NOTE = 'AI 없이 규칙으로 만든 기본 템플릿 요약이에요.'
export const COPY_DONE = '질문을 모두 복사했어요'
export const COPY_FAIL = '복사하지 못했어요. 질문을 길게 눌러 복사해 주세요.'
/** 토스트가 보이는 시간 */
export const TOAST_MS = 2000

export type Confidence = 'high' | 'mid' | 'low'
export const CONFIDENCE_TEXT: Record<Confidence, string> = {
  high: '신뢰도 높음',
  mid: '신뢰도 보통',
  low: '신뢰도 낮음',
}
export const RANGE_NOTE = '실거래와 건물 조건에 따라 차이가 있어요.'

/* data-shortage 문구 (Day 08 UT 개선 #2) */
export const SHORTAGE_REASON = '최근 거래가 적어 가격 범위를 계산하지 못했어요.'
export const SHORTAGE_NOT_SAFE = '데이터가 부족하다고 해서 안전한 건물이라는 뜻은 아니에요.'
export const SIMILAR_NOTE = '비슷한 건물의 실제 거래예요. 이 건물의 가격이 아니에요.'
export const MANAGER_GUIDE = '비슷한 건물 3곳은 위에서 볼 수 있고, 매니저 확인은 원할 때만 무료로 요청하면 돼요.'
export const MANAGER_NOTICE = '매니저 질문은 곧 열려요.'
export const LOAD_FAILED_TEXT = '건축물 정보를 불러오지 못했어요.'
/** 데이터 부족인데 Mock 에 항목이 없을 때 보여 줄 기본 목록 (최소 2개) */
const DEFAULT_UNAVAILABLE = ['이 건물과 비교할 수 있는 면적·거래 시점의 거래 사례', '최근 임대 시세']
export const SIMILAR_SHOWN = 3

export interface ReportView {
  /** 비교 거래가 MIN_COMPS(3) 건 미만 → 데이터 부족 리포트 (US-03) */
  shortage: boolean
  signal: Signal
  summary: string | null
  ruleSummary: string
  risks: (RiskItem & { sources: Source[] })[]
  priceRange: { min: number; max: number; sources: Source[] } | null
  comps: (Comp & { sources: Source[] })[]
  /** 데이터 부족일 때만: 비슷한 건물 3곳 */
  similar: (Comp & { sources: Source[] })[]
  /** 데이터 부족일 때만: 지금 확인할 수 없는 항목 */
  unavailable: string[]
  questions: string[]
  /** 화면에 실제로 쓰인 서로 다른 출처 */
  sourcesUsed: Source[]
  /** "2026년 11월" — 쓰인 출처 중 가장 최근 기준일 */
  asOfLabel: string
  /** 확신도 배지 + 그 이유 */
  confidence: Confidence
  confidenceReason: string
  /** 핵심 3줄 요약 (규칙으로 만듦 — AI 실패 때 기본 템플릿으로도 씀) */
  keyPoints: string[]
}

function resolve(ids: string[], byId: Map<string, Source>): Source[] | null {
  if (ids.length === 0) return null
  const found = ids.map((id) => byId.get(id))
  return found.every((s): s is Source => s !== undefined) ? found : null
}

export function formatAsOf(asOf: string): string {
  const [y, m] = asOf.split('-')
  return `${y}년 ${Number(m)}월`
}

/** 억 원 표기: 41.5 → "41억 5,000만 원" */
export function formatEok(eok: number): string {
  const whole = Math.floor(eok)
  const man = Math.round((eok - whole) * 10000)
  return man > 0 ? `${whole}억 ${man.toLocaleString('ko-KR')}만 원` : `${whole}억 원`
}

export function formatDistance(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)}km` : `${m}m`
}

export function buildReportView(r: DiagnosisResult): ReportView {
  const byId = new Map(r.sources.map((s) => [s.id, s]))
  const used = new Map<string, Source>()
  const track = (list: Source[]) => list.forEach((s) => used.set(s.id, s))

  const risks = r.riskItems.flatMap((item) => {
    const sources = resolve(item.sourceIds, byId)
    if (!sources) return []
    // 못 불러온 항목은 값을 보여 주지 않으므로 출처 개수에도 넣지 않는다
    if (!item.loadFailed) track(sources)
    return [{ ...item, sources }]
  })

  const withSources = (list: Comp[]) =>
    list.flatMap((c) => {
      const sources = resolve(c.sourceIds, byId)
      return sources ? [{ ...c, sources }] : []
    })

  // 판정은 출처가 확인된 비교 거래 수로 한다 (2건 이하 → 데이터 부족)
  const validComps = withSources(r.comps)
  const shortage = validComps.length < MIN_COMPS

  let priceRange: ReportView['priceRange'] = null
  if (!shortage && r.priceRange && r.priceRange.min < r.priceRange.max) {
    const sources = resolve(r.priceRange.sourceIds, byId)
    if (sources) {
      track(sources)
      priceRange = { min: r.priceRange.min, max: r.priceRange.max, sources }
    }
  }

  const comps = priceRange
    ? validComps
        // 가까운 거래부터 3건
        .sort((a, b) => a.distanceM - b.distanceM)
        .slice(0, COMPS_SHOWN)
    : []
  comps.forEach((c) => track(c.sources))

  const similar = shortage
    ? withSources(r.similarBuildings)
        .sort((a, b) => a.distanceM - b.distanceM)
        .slice(0, SIMILAR_SHOWN)
    : []
  similar.forEach((c) => track(c.sources))

  const sourcesUsed = [...used.values()]
  const latest = sourcesUsed.map((s) => s.asOf).sort().at(-1)
  const signal: Signal = shortage ? 'hold' : r.signal

  // 확신도: 비교 거래 부족 → 낮음, AI 설명 실패·못 불러온 자료 → 보통, 그 외 → 높음
  const failedCount = risks.filter((x) => x.loadFailed).length
  let confidence: Confidence = 'high'
  let confidenceReason = `출처 ${sourcesUsed.length}건 · 비교 거래 ${comps.length}건 기준`
  if (shortage) {
    confidence = 'low'
    confidenceReason = `비교 거래가 ${validComps.length}건뿐이라 가격 판단을 보류했어요`
  } else if (failedCount > 0) {
    confidence = 'mid'
    confidenceReason = `자료 ${failedCount}건을 불러오지 못했어요`
  } else if (!r.aiSummary) {
    confidence = 'mid'
    confidenceReason = 'AI 설명 없이 규칙 결과만 보여 드려요'
  }

  // 핵심 3줄 요약: ① 종합 ② 먼저 볼 리스크 ③ 시세
  const shown = risks.filter((x) => !x.loadFailed)
  const warn = shown.filter((x) => x.signal === 'caution' || x.signal === 'danger')
  const top = shown.find((x) => x.signal === 'danger') ?? warn[0]
  const keyPoints = [
    shortage
      ? '종합: 비교 거래가 부족해 판단을 보류했어요.'
      : `종합: ${SIGNAL_TEXT[signal].slice(2)} — 리스크 ${shown.length}개 중 주의·위험 ${warn.length}개예요.`,
    top ? `먼저 볼 항목: ${top.label} — ${top.summary}` : '먼저 볼 항목: 주의가 필요한 리스크는 없어요.',
    priceRange
      ? `참고 시세: ${formatEok(priceRange.min).replace(' 원', '')} ~ ${formatEok(priceRange.max)} (비교 거래 ${comps.length}건)`
      : `참고 시세: 가격 범위 대신 비슷한 건물 ${similar.length}곳의 거래를 보여 드려요.`,
  ]

  return {
    shortage,
    signal,
    summary: r.aiSummary,
    ruleSummary: r.ruleSummary,
    risks,
    priceRange,
    comps,
    similar,
    unavailable: shortage ? (r.unavailable.length >= 2 ? r.unavailable : DEFAULT_UNAVAILABLE) : [],
    questions: r.questions.slice(0, 3),
    sourcesUsed,
    asOfLabel: latest ? formatAsOf(latest) : '',
    confidence,
    confidenceReason,
    keyPoints,
  }
}
