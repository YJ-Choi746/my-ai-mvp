import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import * as diagnoseModule from './mocks/diagnose'
import { AI_FAIL_CAUSE, COPY_DONE, COPY_FAIL, DISCLAIMER, TEMPLATE_NOTE, TOAST_MS } from './report/view'

/** AI 3장면(대기 · 결과 · 오류 Fallback) 디테일 보강 기준 */

function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<App />)
  return user
}

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })

const demo = () => screen.getByRole('complementary', { name: '시연용 컨트롤' })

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
  await advance(3100)
  await act(async () => {
    screen.getByRole('button', { name: '리포트 보기' }).click()
  })
  expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
}

async function turnOnAiFailure(user: ReturnType<typeof setup>) {
  await user.click(within(demo()).getByRole('tab', { name: '오류 체험' }))
  await user.click(within(demo()).getByRole('switch'))
  await user.click(within(demo()).getByRole('tab', { name: '시연용' }))
}

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
})

describe('장면 ① AI 대기', () => {
  it('3단계 진행 문구 + 2~3초 타이머(진행 막대 · 남은 시간)', async () => {
    const user = setup()
    await startWith(user)
    const steps = screen.getByRole('status', { name: '진단 단계' })
    expect(steps.textContent).toContain('입력 확인 중')
    expect(steps.textContent).toContain('AI 분석 중')
    expect(steps.textContent).toContain('결과 정리 중')
    const bar = screen.getByRole('progressbar', { name: '진단 진행률' })
    expect(document.body.textContent).toContain('약 3초 남았어요')

    await advance(1300)
    expect(document.body.textContent).toContain('약 2초 남았어요')
    expect(Number(bar.getAttribute('aria-valuenow'))).toBeGreaterThan(30)

    await advance(1800)
    expect(document.body.textContent).toContain('분석 완료')
    expect(bar.getAttribute('aria-valuenow')).toBe('100')
  })

  it('분석 중 [리포트 보기] 비활성 + [취소] 를 누르면 입력값 그대로 주소 화면으로, 바로 다시 시작할 수 있다', async () => {
    const spy = vi.spyOn(diagnoseModule, 'diagnose')
    const user = setup()
    await startWith(user)
    expect(screen.getByRole('button', { name: '리포트 보기' })).toHaveProperty('disabled', true)

    await advance(500)
    await user.click(screen.getByRole('button', { name: '취소' }))
    expect(screen.getByRole('heading', { name: '주소 확인' })).toBeTruthy()
    // 늦게 끝난 진단이 화면을 바꾸지 않는다
    await advance(4000)
    expect(screen.getByRole('heading', { name: '주소 확인' })).toBeTruthy()

    const start = screen.getByRole('button', { name: '무료 진단 받기' })
    expect(start).toHaveProperty('disabled', false)
    await user.click(start)
    expect(spy).toHaveBeenCalledTimes(2)
    await advance(3100)
    await act(async () => {
      screen.getByRole('button', { name: '리포트 보기' }).click()
    })
    expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
  })
})

describe('장면 ② AI 결과', () => {
  it('신뢰도 배지 + 핵심 3줄 요약 + AI 설명', async () => {
    const user = setup()
    await openReport(user)
    expect(screen.getByText('신뢰도 높음')).toBeTruthy()
    const points = within(screen.getByRole('list', { name: '핵심 3줄 요약' })).getAllByRole('listitem')
    expect(points).toHaveLength(3)
    expect(points[0].textContent).toMatch(/^종합: /)
    expect(points[1].textContent).toMatch(/^먼저 볼 항목: /)
    expect(points[2].textContent).toMatch(/^참고 시세: .*억.*\(비교 거래 3건\)$/)
    expect(document.body.textContent).toContain('AI 설명')
  })

  it('데이터 부족은 "신뢰도 낮음", 자료 일부 실패는 "신뢰도 보통"', async () => {
    const user = setup()
    await openReport(user, '성수이로')
    expect(screen.getByText('신뢰도 낮음')).toBeTruthy()
    cleanup()

    const user2 = setup()
    await openReport(user2, '학동로')
    expect(screen.getByText('신뢰도 보통')).toBeTruthy()
  })

  it('질문 상자 오른쪽 위 [복사] 로 3가지를 한꺼번에 복사 + 2초 토스트', async () => {
    const user = setup()
    await openReport(user)
    const box = screen.getByRole('heading', { name: '상담에서 확인할 질문 3가지' }).closest('section')!
    const copyAll = within(box).getByRole('button', { name: '질문 3가지 모두 복사' })
    expect(within(box).getAllByRole('button')).toHaveLength(1)
    // 제목과 같은 줄(상자 머리)에 있다
    expect(copyAll.parentElement?.className).toContain('section-head')

    const items = within(box).getAllByRole('listitem').map((li) => li.textContent)
    await user.click(copyAll)
    expect(await navigator.clipboard.readText()).toBe(items.map((q, i) => `${i + 1}. ${q}`).join('\n'))
    expect(screen.getByText(COPY_DONE)).toBeTruthy()

    await advance(TOAST_MS + 50)
    expect(screen.queryByText(COPY_DONE)).toBeNull()
  })

  it('복사가 막히면 실패 안내 토스트', async () => {
    const user = setup()
    await openReport(user)
    vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'))
    // 예비 복사(숨은 입력란)도 막힌 브라우저
    Object.defineProperty(document, 'execCommand', { value: () => false, configurable: true })
    await user.click(screen.getByRole('button', { name: '질문 3가지 모두 복사' }))
    expect(screen.getByText(COPY_FAIL)).toBeTruthy()
  })

  it('참고 정보 고지는 화면 하단 고정 영역에 있다', async () => {
    const user = setup()
    await openReport(user)
    expect(screen.getByText(DISCLAIMER).closest('.report__dock')).toBeTruthy()
  })
})

describe('장면 ③ AI 오류 Fallback', () => {
  it('친절한 원인 + [다시 시도] + 대체 수단(기본 템플릿 보기 · 전문가에게 묻기)', async () => {
    const user = setup()
    await turnOnAiFailure(user)
    await openReport(user)
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain(AI_FAIL_CAUSE)
    expect(alert.textContent).not.toMatch(/Error|500/)
    expect(within(alert).getByRole('button', { name: '다시 시도' })).toBeTruthy()
    expect(screen.getByText('신뢰도 보통')).toBeTruthy()

    // 기본 템플릿 보기 → 규칙으로 만든 3줄 요약
    expect(screen.queryByRole('list', { name: '핵심 3줄 요약' })).toBeNull()
    await user.click(within(alert).getByRole('button', { name: '기본 템플릿 보기' }))
    expect(within(alert).getByText(TEMPLATE_NOTE)).toBeTruthy()
    expect(within(within(alert).getByRole('list', { name: '핵심 3줄 요약' })).getAllByRole('listitem')).toHaveLength(3)

    // 전문가에게 묻기 → 질문 화면
    await user.click(within(alert).getByRole('button', { name: '전문가에게 묻기' }))
    expect(screen.getByRole('heading', { name: /질문/ })).toBeTruthy()
  })
})
