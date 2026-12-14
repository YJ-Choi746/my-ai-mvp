import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App, { DIAGNOSIS_TIMEOUT_MS } from './App'
import * as diagnoseModule from './mocks/diagnose'
import { DISCLAIMER } from './report/view'
import { demo } from './test/demo'

/** 진단 로딩 · 리포트 · 실패 (diagnosis-report) */

function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<App />)
  return user
}

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })


/** 예시 데이터(시나리오 ①) 또는 검색어로 주소를 골라 진단 시작 */
async function startWith(user: ReturnType<typeof setup>, search?: string) {
  await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
  if (search) {
    await user.click(screen.getByRole('button', { name: '다시 찾기' }))
    const input = screen.getByRole('searchbox', { name: '진단할 건물 주소' })
    await user.clear(input)
    await user.type(input, search)
    await user.click(within(screen.getByRole('list', { name: '주소 검색 결과' })).getAllByRole('button')[0])
  }
  await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))
}

async function openReport(user: ReturnType<typeof setup>, search?: string) {
  await startWith(user, search)
  await finish()
  expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
}

/** 진단 3초 → [리포트 보기] 클릭 (자동으로 넘어가지 않음) */
async function finish() {
  await advance(3100)
  await act(async () => {
    screen.getByRole('button', { name: '리포트 보기' }).click()
  })
}

describe('진단 로딩 (tasks 1.1)', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('단계가 차례로 ✓ 되고, 완료 전 [리포트 보기] 는 비활성이며, 끝나도 자동으로 넘어가지 않고 [리포트 보기] 를 눌러야 열린다', async () => {
    const user = setup()
    await startWith(user)
    const steps = () => screen.getByRole('status', { name: '진단 단계' })
    const report = () => screen.getByRole('button', { name: '리포트 보기' })

    expect(steps().textContent).toContain('입력 확인 중 진행')
    expect(report()).toHaveProperty('disabled', true)

    await advance(1000)
    expect(steps().textContent).toContain('입력 확인 중 완료')
    expect(steps().textContent).toContain('AI 분석 중 진행')
    expect(report()).toHaveProperty('disabled', true)
    await user.click(report()) // 눌러도 반응 없음
    expect(screen.queryByRole('heading', { name: '진단 리포트' })).toBeNull()

    await advance(2050)
    expect(steps().textContent).toContain('결과 정리 중 완료')
    expect(report()).toHaveProperty('disabled', false)

    // 자동으로 넘어가지 않는다
    await advance(2000)
    expect(screen.queryByRole('heading', { name: '진단 리포트' })).toBeNull()
    await user.click(report())
    expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
  })

  it('끝난 뒤 [리포트 보기] 를 누르면 바로 열린다', async () => {
    const user = setup()
    await startWith(user)
    await advance(3050)
    await user.click(screen.getByRole('button', { name: '리포트 보기' }))
    expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
  })
})

describe('진단 리포트 본문', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('맨 위 완료 라벨, 주소·건물 유형, 종합 신호등(현재 등급만 색) (tasks 2.1)', async () => {
    const user = setup()
    await openReport(user)
    expect(screen.getByText('진단 완료 · 출처 3건 · 기준일 2026년 11월')).toBeTruthy()
    expect(document.body.textContent).toContain('꼬마빌딩 · 서울 마포구 와우산로 120')

    const row = screen.getByRole('list', { name: '신호등 등급' })
    const items = within(row).getAllByRole('listitem')
    const current = items.filter((li) => li.getAttribute('aria-current') === 'true')
    expect(current).toHaveLength(1)
    expect(current[0].textContent).toBe('▲ 주의')
    expect(current[0].className).toContain('signal--caution')
    for (const li of items.filter((x) => x !== current[0])) expect(li.className).toContain('signal--off')
  })

  it('리스크 항목마다 [근거 보기] 를 누르면 출처명과 기준일이 보인다 (tasks 2.2)', async () => {
    const user = setup()
    await openReport(user)
    const risks = screen.getByRole('heading', { name: '리스크 항목' }).parentElement!
    const items = within(risks).getAllByRole('listitem')
    expect(items.length).toBe(4)
    for (const item of items) {
      await user.click(within(item).getByRole('button', { name: '근거 보기' }))
      const ev = within(item).getByRole('list')
      expect(ev.textContent).toMatch(/(국토교통부|건축물대장|토지이음).* · 기준일 2026년 11월/)
    }
  })

  it('참고 시세는 범위 + 비교 거래 정확히 3건 + 각 출처, 단일 가격 없음 (tasks 2.3)', async () => {
    const user = setup()
    await openReport(user)
    const price = screen.getByRole('heading', { name: '참고 시세' }).parentElement!
    expect(price.textContent).toContain('38억 ~ 44억 원')
    expect(price.textContent).toContain('실거래와 건물 조건에 따라 차이가 있어요.')
    const comps = within(price).getAllByRole('listitem')
    expect(comps).toHaveLength(3)
    for (const c of comps) {
      expect(c.textContent).toMatch(/\d+억/)
      expect(c.textContent).toMatch(/\d{4}년 \d+월 거래/)
      expect(c.textContent).toMatch(/\d+(m|\.\dkm) 거리/)
      expect(c.textContent).toContain('출처: 국토교통부 실거래가 공개시스템')
    }

    // 금액(억)은 범위·비교 거래 안에서만 나온다 → 단일 추정 가격 없음
    const walker = document.createTreeWalker(document.querySelector('.app__sheet')!, NodeFilter.SHOW_TEXT)
    const stray: string[] = []
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (/\d+억/.test(n.textContent ?? '') && !(n.parentElement?.closest('[data-price]'))) stray.push(n.textContent!)
    }
    expect(stray).toEqual([])
    expect(document.body.textContent).not.toMatch(/적정가|추정가|예상 가격/)
  })

  it('상담 질문 3가지와 맨 아래 참고 정보 고지가 있다 (tasks 2.4)', async () => {
    const user = setup()
    await openReport(user)
    const q = screen.getByRole('heading', { name: '상담에서 확인할 질문 3가지' }).closest('section')!
    expect(within(q).getAllByRole('listitem')).toHaveLength(3)
    expect(screen.getByText(DISCLAIMER)).toBeTruthy()
  })

  it.each([
    ['② 데이터 부족', '성수이로'],
    ['③ AI 설명 실패', '도산대로'],
  ])('%s 리포트에도 고지와 완료 라벨이 있다 (tasks 2.4)', async (_, search) => {
    const user = setup()
    await openReport(user, search)
    expect(screen.getByText(DISCLAIMER)).toBeTruthy()
    expect(document.body.textContent).toMatch(/진단 완료 · 출처 \d건 · 기준일/)
  })

  it('[전문가 상담] 은 전문가 찾기로, [다른 건물 진단하기] 는 주소 선택으로 (tasks 2.5 → unknowns-and-question 2.2)', async () => {
    const user = setup()
    await openReport(user)
    await user.click(screen.getByRole('button', { name: '전문가 상담' }))
    expect(screen.getByRole('heading', { name: '전문가 찾기' })).toBeTruthy()
    await user.click(within(screen.getByRole('navigation', { name: '주요 메뉴' })).getByRole('button', { name: '내 매물' }))

    await user.click(screen.getByRole('button', { name: '다른 건물 진단하기' }))
    expect(screen.getByRole('heading', { name: '주소 확인' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '무료 진단 받기' })).toHaveProperty('disabled', true)
  })
})

describe('진단 실패 처리', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('연결 끊김: 문구 + [다시 시도] + 다른 방법, 재시도하면 같은 주소로 다시 진단 (tasks 3.1)', async () => {
    const spy = vi
      .spyOn(diagnoseModule, 'diagnose')
      .mockRejectedValueOnce(new diagnoseModule.DiagnoseError('NETWORK', 'x'))
    const user = setup()
    await startWith(user)
    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('인터넷 연결이 끊겨 진단 자료를 받아 오지 못했어요')
    expect(alert.textContent).not.toContain('로딩 실패!')
    // 토스트로도 알림
    expect(screen.getByRole('status').textContent).toBe('로딩 실패! 네트워크를 확인해주세요')
    expect(alert.textContent).toContain('다른 건물 진단하기')
    expect(document.body.textContent).toContain('와우산로 120') // 주소 유지

    await user.click(within(alert).getByRole('button', { name: '다시 시도' }))
    expect(spy).toHaveBeenCalledTimes(2)
    expect(spy.mock.calls[1][0]).toBe(spy.mock.calls[0][0])
    await finish()
    expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
  })

  it('시간 초과: 정해진 시간 안에 안 끝나면 시간 초과 문구 (tasks 3.1)', async () => {
    vi.spyOn(diagnoseModule, 'diagnose').mockImplementationOnce(() => new Promise(() => {}))
    const user = setup()
    await startWith(user)
    await advance(DIAGNOSIS_TIMEOUT_MS + 10)
    expect(screen.getByRole('alert').textContent).toContain('정해진 시간 안에 끝나지 않았어요')
  })

  it('AI 설명 실패: 신호등·리스크·시세·출처는 그대로, 요약 자리에 원인 안내 + [다시 시도] + 대체 수단 (tasks 3.2)', async () => {
    const user = setup()
    await user.click(within(demo()).getByRole('tab', { name: '오류 체험' }))
    await user.click(screen.getByRole('switch'))
    await user.click(within(demo()).getByRole('tab', { name: '시연용' }))
    await openReport(user)
    expect(screen.getByRole('alert').textContent).toContain('쉬운 설명을 만들지 못했어요. 원문 자료를 함께 보여 드려요.')
    expect(screen.getByRole('alert').textContent).toContain('규칙 결과:')
    expect(screen.getByRole('list', { name: '신호등 등급' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '참고 시세' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '리스크 항목' })).toBeTruthy()

    // 토글을 끄고 다시 만들면 쉬운 설명이 나온다
    await user.click(within(demo()).getByRole('tab', { name: '오류 체험 · 켜짐' }))
    await user.click(screen.getByRole('switch'))
    await user.click(screen.getByRole('button', { name: '다시 시도' }))
    await finish()
    expect(screen.queryByRole('alert')).toBeNull()
    expect(document.body.textContent).toContain('최근 3년 주변 거래가 꾸준해')
  })

  it.each([
    ['네트워크 실패', '로딩 실패! 네트워크를 확인해주세요'],
    ['AI 판정 실패', '로딩 실패! 창을 닫고 다시 시도해주세요'],
    ['시간 초과', '로딩 실패! 시간이 초과되었습니다'],
    ['권한 없음', '로딩 실패! 매니저에게 문의해주세요'],
  ])('[진단 로딩 실패 체험] %s → 토스트 "%s", 다시 시도하면 정상 진단', async (label, text) => {
    const user = setup()
    await user.click(within(demo()).getByRole('tab', { name: '오류 체험' }))
    await user.click(within(demo()).getByRole('radio', { name: label }))
    await user.click(within(demo()).getByRole('tab', { name: '시연용' }))
    await startWith(user)
    await advance(1300)
    expect(screen.getByRole('status').textContent).toBe(text)
    // 화면에는 빨간 짧은 문구 대신 실패 이유
    expect(screen.getByRole('alert').textContent).not.toContain(text)
    expect(screen.getByRole('heading', { name: '왜 실패했나요?' })).toBeTruthy()
    await user.click(within(screen.getByRole('alert')).getByRole('button', { name: '다시 시도' }))
    await finish()
    expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
  })
})
