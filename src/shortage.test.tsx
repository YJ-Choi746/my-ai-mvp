import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { demo as openDemo } from './test/demo'
import { SCENARIOS } from './mocks/scenarios'
import type { Comp, DiagnosisResult } from './mocks/types'
import {
  DISCLAIMER,
  LOAD_FAILED_TEXT,
  MANAGER_GUIDE,
  SHORTAGE_NOT_SAFE,
  SHORTAGE_REASON,
  buildReportView,
} from './report/view'

/** 데이터 부족 리포트 (data-shortage) */

const comp = (id: string, distanceM: number): Comp => ({
  id,
  buildingType: '꼬마빌딩',
  dealDate: '2026-01',
  amount: 30,
  distanceM,
  sourceIds: ['molit'],
})

function withComps(n: number): DiagnosisResult {
  const r = structuredClone({ ...SCENARIOS.S1_ENOUGH, addressId: 'A1' })
  r.comps = Array.from({ length: n }, (_, i) => comp(`c${i}`, 100 * (i + 1)))
  r.similarBuildings = [comp('s1', 900), comp('s2', 1000), comp('s3', 1100)]
  return r
}

describe('비교 거래 부족 판정 (tasks 1.1)', () => {
  it('비교 거래 2건 → 데이터 부족: 범위 숨김 · 판단 보류 · 비슷한 건물 3곳 · 확인할 수 없는 항목 2개 이상', () => {
    const v = buildReportView(withComps(2))
    expect(v.shortage).toBe(true)
    expect(v.signal).toBe('hold')
    expect(v.priceRange).toBeNull()
    expect(v.comps).toHaveLength(0)
    expect(v.similar).toHaveLength(3)
    expect(v.unavailable.length).toBeGreaterThanOrEqual(2)
  })

  it('비교 거래 3건 → 정상 리포트', () => {
    const v = buildReportView(withComps(3))
    expect(v.shortage).toBe(false)
    expect(v.signal).toBe('caution')
    expect(v.priceRange).not.toBeNull()
    expect(v.comps).toHaveLength(3)
    expect(v.similar).toHaveLength(0)
    expect(v.unavailable).toHaveLength(0)
  })

  it('출처 없는 비교 거래는 세지 않는다 (3건 중 1건이 출처 없음 → 부족)', () => {
    const r = withComps(3)
    r.comps[0].sourceIds = []
    expect(buildReportView(r).shortage).toBe(true)
  })

  it('비슷한 건물도 출처가 있어야 보이고, 출처는 출처 개수에 들어간다', () => {
    const r = withComps(1)
    r.similarBuildings[0].sourceIds = []
    const v = buildReportView(r)
    expect(v.similar.map((s) => s.id)).toEqual(['s2', 's3'])
    expect(v.sourcesUsed.map((s) => s.id)).toContain('molit')
  })
})

function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<App />)
  return user
}
const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

async function openReportFor(user: ReturnType<typeof setup>, search: string) {
  const demo = openDemo()
  await user.click(within(demo).getByRole('button', { name: '예시 데이터 채우기' }))
  await user.click(screen.getByRole('button', { name: '다시 찾기' }))
  const input = screen.getByRole('searchbox', { name: '진단할 건물 주소' })
  await user.clear(input)
  await user.type(input, search)
  await user.click(within(screen.getByRole('list', { name: '주소 검색 결과' })).getAllByRole('button')[0])
  await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))
  await advance(3100)
  await act(async () => {
    screen.getByRole('button', { name: '리포트 보기' }).click()
  })
  expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
}

describe('데이터 부족 리포트 화면 (시나리오 ② 성수이로)', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('범위 숨김 + 회색 "○ 판단 보류" + 이유 1줄 + 오해 방지 안내, 라벨·고지 유지 (tasks 1.2)', async () => {
    const user = setup()
    await openReportFor(user, '성수이로')
    expect(screen.queryByRole('heading', { name: '참고 시세' })).toBeNull()
    const row = screen.getByRole('list', { name: '신호등 등급' })
    const current = within(row).getAllByRole('listitem').filter((li) => li.getAttribute('aria-current') === 'true')
    expect(current).toHaveLength(1)
    expect(current[0].textContent).toBe('○ 판단 보류')
    expect(current[0].className).toContain('signal--hold')

    const summary = screen.getByRole('heading', { name: /종합 판단/ }).closest('section')!
    expect(summary.textContent).toContain(SHORTAGE_REASON)
    expect(summary.textContent).toContain(SHORTAGE_NOT_SAFE)
    expect(document.body.textContent).toMatch(/진단 완료 · 출처 \d건 · 기준일/)
    expect(screen.getByText(DISCLAIMER)).toBeTruthy()
  })

  it('비슷한 건물 3곳(거래일·금액·거리·출처)이 매니저 버튼보다 위에 있다 (tasks 2.1)', async () => {
    const user = setup()
    await openReportFor(user, '성수이로')
    const list = screen.getByRole('list', { name: '비슷한 건물 거래' })
    const items = within(list).getAllByRole('listitem')
    expect(items).toHaveLength(3)
    for (const it of items) {
      expect(it.textContent).toMatch(/\d+억/)
      expect(it.textContent).toMatch(/\d{4}년 \d+월 거래/)
      expect(it.textContent).toMatch(/(m|km) 거리/)
      expect(it.textContent).toContain('출처:')
    }
    expect(document.body.textContent).toContain('이 건물의 가격이 아니에요')

    const btn = screen.getByRole('button', { name: '매니저에게 무료로 물어보기' })
    // 문서 순서: 목록이 버튼보다 먼저
    expect(list.compareDocumentPosition(btn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('매니저 요청은 선택: 안내 문구, "반드시"·"확인 필요" 없음, 누르면 데이터 유형이 골라진 질문 화면 (tasks 2.2)', async () => {
    const user = setup()
    await openReportFor(user, '성수이로')
    expect(screen.getByText(MANAGER_GUIDE)).toBeTruthy()
    expect(document.body.textContent).not.toMatch(/반드시|확인 필요/)
    await user.click(screen.getByRole('button', { name: '매니저에게 무료로 물어보기' }))
    expect(screen.getByRole('heading', { name: '전문가에게 질문' })).toBeTruthy()
    expect(screen.getByRole('button', { name: /^데이터/ }).getAttribute('aria-pressed')).toBe('true')
    await user.click(screen.getByRole('button', { name: '이전 단계로' }))

    // 요청 없이 계속
    await user.click(screen.getByRole('button', { name: '다른 건물 진단하기' }))
    expect(screen.getByRole('heading', { name: '주소 확인' })).toBeTruthy()
  })

  it('추천 매물 3개: 매니저 요청 버튼 아래, 지금 주소는 빼고, 누르면 매물 상세 → [이 매물 진단하기] 로 주소 화면', async () => {
    const user = setup()
    await openReportFor(user, '성수이로')
    const list = screen.getByRole('list', { name: '추천 매물' })
    const items = within(list).getAllByRole('button')
    expect(items).toHaveLength(3)
    expect(list.textContent).not.toContain('성수 공방빌딩')
    const mgr = screen.getByRole('button', { name: '매니저에게 무료로 물어보기' })
    expect(mgr.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    await user.click(items[0])
    const dlg = screen.getByRole('dialog')
    expect(dlg.textContent).toContain('상세정보')
    await user.click(within(dlg).getByRole('button', { name: '이 매물 진단하기' }))
    expect(screen.getByRole('heading', { name: '주소 확인' })).toBeTruthy()
    expect(document.body.textContent).not.toContain('성수이로 77')
  })

  it('지금 확인할 수 없는 항목이 2개 이상 (tasks 2.3)', async () => {
    const user = setup()
    await openReportFor(user, '성수이로')
    const sec = screen.getByRole('heading', { name: '지금 확인할 수 없는 항목' }).parentElement!
    expect(within(sec).getAllByRole('listitem').length).toBeGreaterThanOrEqual(2)
  })

  it('정상 리포트에는 데이터 부족 블록이 없다', async () => {
    const user = setup()
    await openReportFor(user, '와우산로')
    expect(screen.queryByRole('heading', { name: '지금 확인할 수 없는 항목' })).toBeNull()
    expect(screen.queryByRole('button', { name: '매니저에게 무료로 물어보기' })).toBeNull()
    expect(screen.queryByRole('list', { name: '추천 매물' })).toBeNull()
    expect(document.body.textContent).not.toContain(SHORTAGE_REASON)
  })
})

describe('일부 자료를 못 불러온 항목 (tasks 3.1, 학동로 210 = 건축물대장 실패 주소)', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('건축물대장 항목만 "○ 확인 불가" + [다시 불러오기], 다른 항목·시세는 정상', async () => {
    const user = setup()
    await openReportFor(user, '학동로')
    const risks = screen.getByRole('heading', { name: '리스크 항목' }).parentElement!
    const items = within(risks).getAllByRole('listitem')
    const failed = items.filter((li) => li.textContent?.includes('○ 확인 불가'))
    // 건축물대장 출처 항목: 건물 노후도, 위반건축물 여부
    expect(failed.map((li) => li.querySelector('strong')?.textContent).sort()).toEqual(['건물 노후도', '위반건축물 여부'])
    for (const li of failed) {
      expect(li.textContent).toContain(LOAD_FAILED_TEXT)
      expect(within(li).getByRole('button', { name: '다시 불러오기' })).toBeTruthy()
    }
    const ok = items.filter((li) => !failed.includes(li))
    expect(ok.length).toBe(2)
    for (const li of ok) expect(within(li).getByRole('button', { name: '근거 보기' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '참고 시세' })).toBeTruthy()
    // 못 불러온 건축물대장은 출처 개수에서 빠짐 (실거래가 · 토지이음 = 2건)
    expect(document.body.textContent).toContain('진단 완료 · 출처 2건')
  })

  it('[다시 불러오기] 성공 시 그 항목이 정상 신호등과 출처로 바뀐다', async () => {
    const user = setup()
    await openReportFor(user, '학동로')
    const risks = () => screen.getByRole('heading', { name: '리스크 항목' }).parentElement!
    const row = () =>
      within(risks())
        .getAllByRole('listitem')
        .find((li) => li.querySelector('strong')?.textContent === '건물 노후도')!

    await user.click(within(row()).getByRole('button', { name: '다시 불러오기' }))
    expect(within(row()).getByRole('button', { name: '불러오는 중' })).toHaveProperty('disabled', true)
    await advance(900)
    expect(row().textContent).toContain('▲ 주의')
    expect(row().textContent).not.toContain('확인 불가')
    await user.click(within(row()).getByRole('button', { name: '근거 보기' }))
    expect(row().textContent).toContain('건축물대장 (세움터) · 기준일 2026년 11월')
    expect(document.body.textContent).toContain('진단 완료 · 출처 3건')
    // 나머지 실패 항목은 그대로
    expect(within(risks()).getAllByText('○ 확인 불가')).toHaveLength(1)
  })
})
