import { describe, expect, it, vi } from 'vitest'
import { ADDRESSES, BETA_DISTRICTS, SAMPLE_DRAFT, getAddress, searchAddresses } from './addresses'
import { DiagnoseError, diagnose } from './diagnose'
import { MIN_COMPS, SCENARIOS } from './scenarios'
import type { ScenarioId } from './types'

describe('Mock 시나리오 데이터 (tasks 2.1)', () => {
  const ids = Object.keys(SCENARIOS) as ScenarioId[]

  it('시나리오는 3종이다', () => {
    expect(ids.sort()).toEqual(['S1_ENOUGH', 'S2_SHORTAGE', 'S3_AI_FAIL'])
  })

  it.each(ids)('%s: 모든 수치에 출처가 있고, 그 출처가 sources 목록에 있다', (id) => {
    const s = SCENARIOS[id]
    const known = new Set(s.sources.map((src) => src.id))
    const used = [
      ...s.riskItems.flatMap((r) => r.sourceIds),
      ...(s.priceRange ? s.priceRange.sourceIds : []),
      ...s.comps.flatMap((c) => c.sourceIds),
      ...s.similarBuildings.flatMap((c) => c.sourceIds),
    ]
    for (const item of [...s.riskItems, ...s.comps, ...s.similarBuildings]) {
      expect(item.sourceIds.length, `${id}/${item.id}`).toBeGreaterThan(0)
    }
    if (s.priceRange) expect(s.priceRange.sourceIds.length).toBeGreaterThan(0)
    for (const srcId of used) expect(known.has(srcId), `${id}: ${srcId}`).toBe(true)
    for (const src of s.sources) expect(src.asOf).toMatch(/^\d{4}-\d{2}$/)
  })

  it('① 데이터 충분: 비교 거래 3건 이상 + 가격 범위 있음', () => {
    expect(SCENARIOS.S1_ENOUGH.comps.length).toBeGreaterThanOrEqual(MIN_COMPS)
    expect(SCENARIOS.S1_ENOUGH.priceRange).not.toBeNull()
  })

  it('② 데이터 부족: 비교 거래 2건 이하 + 가격 범위 없음 + 비슷한 건물 3곳', () => {
    expect(SCENARIOS.S2_SHORTAGE.comps.length).toBeLessThan(MIN_COMPS)
    expect(SCENARIOS.S2_SHORTAGE.priceRange).toBeNull()
    expect(SCENARIOS.S2_SHORTAGE.similarBuildings).toHaveLength(3)
  })

  it('③ AI 설명 실패: AI 요약은 없고 규칙 결과는 있다', () => {
    expect(SCENARIOS.S3_AI_FAIL.aiSummary).toBeNull()
    expect(SCENARIOS.S3_AI_FAIL.ruleSummary).not.toBe('')
    expect(SCENARIOS.S3_AI_FAIL.riskItems.length).toBeGreaterThan(0)
  })

  it('가격 범위는 최저 < 최고 (단일 가격 아님)', () => {
    for (const id of ids) {
      const r = SCENARIOS[id].priceRange
      if (r) expect(r.min).toBeLessThan(r.max)
    }
  })
})

describe('Mock 주소', () => {
  it('베타 지역 주소는 마포구·성동구·강남구이고, 밖 주소가 1개 이상 있다', () => {
    for (const a of ADDRESSES.filter((x) => x.inBeta)) {
      expect(BETA_DISTRICTS as readonly string[]).toContain(a.district)
      expect(a.scenario).not.toBeNull()
    }
    expect(ADDRESSES.some((a) => !a.inBeta)).toBe(true)
  })

  it('세 시나리오 모두 주소가 있다', () => {
    const scenarios = new Set(ADDRESSES.map((a) => a.scenario))
    expect(scenarios).toEqual(new Set(['S1_ENOUGH', 'S2_SHORTAGE', 'S3_AI_FAIL', null]))
  })

  it('도로명·지번·건물명으로 검색되고 공백은 무시한다', () => {
    expect(searchAddresses('서교동').map((a) => a.id)).toEqual(['A1'])
    expect(searchAddresses('와우산로120').map((a) => a.id)).toEqual(['A1'])
    expect(searchAddresses('성수 공방').map((a) => a.id)).toEqual(['A3'])
    expect(searchAddresses('없는주소')).toEqual([])
    expect(searchAddresses('  ')).toEqual([])
  })

  it('예시 데이터는 시나리오 ① 주소다', () => {
    expect(getAddress(SAMPLE_DRAFT.addressId)?.scenario).toBe('S1_ENOUGH')
  })
})

describe('Mock 진단 함수 (tasks 2.2)', () => {
  it('단계 0→1→2 순서로 알리고 시나리오 ① 결과를 준다', async () => {
    const steps: number[] = []
    const r = await diagnose('A1', { stepMs: 0, onStep: (s) => steps.push(s) })
    expect(steps).toEqual([0, 1, 2])
    expect(r.scenario).toBe('S1_ENOUGH')
    expect(r.addressId).toBe('A1')
    expect(r.aiSummary).not.toBeNull()
  })

  it('시나리오 ② 주소는 데이터 부족 결과', async () => {
    const r = await diagnose('A3', { stepMs: 0 })
    expect(r.priceRange).toBeNull()
    expect(r.comps.length).toBeLessThan(MIN_COMPS)
  })

  it('시나리오 ③ 주소는 AI 요약이 없다', async () => {
    const r = await diagnose('A5', { stepMs: 0 })
    expect(r.aiSummary).toBeNull()
  })

  it('forceAiFailure 를 켜면 시나리오 ① 주소도 AI 요약 없이 규칙 결과만 온다', async () => {
    const r = await diagnose('A1', { stepMs: 0, forceAiFailure: true })
    expect(r.aiSummary).toBeNull()
    expect(r.priceRange).not.toBeNull()
    expect(r.riskItems.length).toBeGreaterThan(0)
  })

  it('결과를 바꿔도 Mock 원본은 바뀌지 않는다', async () => {
    const r = await diagnose('A1', { stepMs: 0 })
    r.riskItems.pop()
    expect(SCENARIOS.S1_ENOUGH.riskItems).toHaveLength(4)
  })

  it('베타 지역 밖 주소는 OUT_OF_BETA 오류', async () => {
    await expect(diagnose('X1', { stepMs: 0 })).rejects.toMatchObject({ code: 'OUT_OF_BETA' })
  })

  it('없는 주소는 NOT_FOUND 오류', async () => {
    await expect(diagnose('nope', { stepMs: 0 })).rejects.toBeInstanceOf(DiagnoseError)
  })

  it('기본 지연은 합계 약 3초다', async () => {
    vi.useFakeTimers()
    const p = diagnose('A1')
    let done = false
    p.then(() => (done = true))
    await vi.advanceTimersByTimeAsync(2900)
    expect(done).toBe(false)
    await vi.advanceTimersByTimeAsync(200)
    expect(done).toBe(true)
    vi.useRealTimers()
  })
})
