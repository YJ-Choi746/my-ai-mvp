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
export const RANGE_NOTE = '실거래와 건물 조건에 따라 차이가 있어요.'

export interface ReportView {
  signal: Signal
  summary: string | null
  ruleSummary: string
  risks: (RiskItem & { sources: Source[] })[]
  priceRange: { min: number; max: number; sources: Source[] } | null
  comps: (Comp & { sources: Source[] })[]
  questions: string[]
  /** 화면에 실제로 쓰인 서로 다른 출처 */
  sourcesUsed: Source[]
  /** "2026년 11월" — 쓰인 출처 중 가장 최근 기준일 */
  asOfLabel: string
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
    track(sources)
    return [{ ...item, sources }]
  })

  let priceRange: ReportView['priceRange'] = null
  if (r.priceRange && r.priceRange.min < r.priceRange.max) {
    const sources = resolve(r.priceRange.sourceIds, byId)
    if (sources) {
      track(sources)
      priceRange = { min: r.priceRange.min, max: r.priceRange.max, sources }
    }
  }

  const comps = priceRange
    ? [...r.comps]
        .flatMap((c) => {
          const sources = resolve(c.sourceIds, byId)
          return sources ? [{ ...c, sources }] : []
        })
        // 가까운 거래부터 3건
        .sort((a, b) => a.distanceM - b.distanceM)
        .slice(0, COMPS_SHOWN)
    : []
  comps.forEach((c) => track(c.sources))

  const sourcesUsed = [...used.values()]
  const latest = sourcesUsed.map((s) => s.asOf).sort().at(-1)

  return {
    signal: r.signal,
    summary: r.aiSummary,
    ruleSummary: r.ruleSummary,
    risks,
    priceRange,
    comps,
    questions: r.questions.slice(0, 3),
    sourcesUsed,
    asOfLabel: latest ? formatAsOf(latest) : '',
  }
}
