import { describe, expect, it } from 'vitest'
import { SCENARIOS } from '../mocks/scenarios'
import type { DiagnosisResult } from '../mocks/types'
import { COMPS_SHOWN, buildReportView, formatDistance, formatEok } from './view'

const s1 = (): DiagnosisResult => structuredClone({ ...SCENARIOS.S1_ENOUGH, addressId: 'A1' })

describe('리포트 화면 데이터 (diagnosis-report)', () => {
  it('출처 개수는 화면에 쓰인 서로 다른 출처 수와 같다 (tasks 2.1)', () => {
    const v = buildReportView(s1())
    const ids = new Set([
      ...v.risks.flatMap((r) => r.sources.map((s) => s.id)),
      ...(v.priceRange?.sources.map((s) => s.id) ?? []),
      ...v.comps.flatMap((c) => c.sources.map((s) => s.id)),
    ])
    expect(v.sourcesUsed.map((s) => s.id).sort()).toEqual([...ids].sort())
    expect(v.sourcesUsed).toHaveLength(3)
    expect(v.asOfLabel).toBe('2026년 11월')
  })

  it('출처가 없거나 모르는 출처를 가리키는 값은 빠진다 (tasks 2.2)', () => {
    const r = s1()
    r.riskItems.push({ id: 'x', label: '출처 없는 항목', signal: 'safe', summary: '근거 없음', sourceIds: [] })
    r.riskItems.push({ id: 'y', label: '모르는 출처', signal: 'safe', summary: '근거 없음', sourceIds: ['ghost'] })
    r.comps.push({ id: 'cx', buildingType: '꼬마빌딩', dealDate: '2026-10', amount: 50, distanceM: 10, sourceIds: [] })
    const v = buildReportView(r)
    expect(v.risks.map((x) => x.id)).not.toContain('x')
    expect(v.risks.map((x) => x.id)).not.toContain('y')
    expect(v.comps.map((c) => c.id)).not.toContain('cx')
  })

  it('출처 없는 가격 범위는 보이지 않는다', () => {
    const r = s1()
    r.priceRange = { min: 30, max: 40, sourceIds: [] }
    expect(buildReportView(r).priceRange).toBeNull()
  })

  it('비교 거래는 정확히 3건, 가까운 순서 (tasks 2.3)', () => {
    const v = buildReportView(s1())
    expect(v.comps).toHaveLength(COMPS_SHOWN)
    const d = v.comps.map((c) => c.distanceM)
    expect(d).toEqual([...d].sort((a, b) => a - b))
  })

  it('최저 = 최고 인 범위(단일 가격)는 보여 주지 않는다', () => {
    const r = s1()
    r.priceRange = { min: 40, max: 40, sourceIds: ['molit'] }
    const v = buildReportView(r)
    expect(v.priceRange).toBeNull()
    expect(v.comps).toHaveLength(0)
  })

  it('질문은 3개', () => {
    for (const id of ['S1_ENOUGH', 'S2_SHORTAGE', 'S3_AI_FAIL'] as const) {
      expect(buildReportView({ ...SCENARIOS[id], addressId: 'A' }).questions).toHaveLength(3)
    }
  })

  it('금액·거리 표기', () => {
    expect(formatEok(41.5)).toBe('41억 5,000만 원')
    expect(formatEok(39)).toBe('39억 원')
    expect(formatDistance(320)).toBe('320m')
    expect(formatDistance(1300)).toBe('1.3km')
  })
})
