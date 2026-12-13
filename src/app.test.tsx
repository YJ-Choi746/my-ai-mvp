import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import * as diagnoseModule from './mocks/diagnose'

/** 실제 지연(3초) 대신 가짜 타이머로 진단을 끝까지 진행 */
async function finishDiagnosis() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3100)
  })
}

describe('앱 틀과 시연 컨트롤', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('처음에는 Empty 상태이고 [무료 진단 받기] 가 비활성이다', () => {
    render(<App />)
    expect(screen.getByText('아직 진단할 건물이 없어요')).toBeTruthy()
    expect(screen.getByRole('button', { name: '무료 진단 받기' })).toHaveProperty('disabled', true)
  })

  it('[예시 데이터 채우기] 를 누르면 조건·주소가 채워지고 진단 버튼이 활성화된다 (tasks 3.1)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    const demo = screen.getByRole('complementary', { name: '시연용 컨트롤' })
    await user.click(within(demo).getByRole('button', { name: '예시 데이터 채우기' }))

    const cond = screen.getByRole('region', { name: '진단 조건' })
    expect(cond.textContent).toContain('매매')
    expect(cond.textContent).toContain('꼬마빌딩')
    expect(cond.textContent).toContain('40억')
    expect(cond.textContent).toContain('와우산로 120')
    expect(screen.getByRole('button', { name: '무료 진단 받기' })).toHaveProperty('disabled', false)
  })

  it('진단하면 단계 문구 3개가 보이고, 끝나면 정상 결과가 나온다', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: '예시 데이터 채우기' })[0])
    await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))

    const status = screen.getByRole('status')
    for (const label of ['주소 확인', '분석 중', '리포트']) expect(status.textContent).toContain(label)
    await finishDiagnosis()
    const result = screen.getByRole('region', { name: '진단 결과 미리보기' })
    expect(result.textContent).toContain('▲ 주의')
    expect(result.textContent).toContain('출처 3건')
    expect(result.textContent).not.toContain('쉬운 설명을 만들지 못했어요')
  })

  it('[오류 Fallback 체험] 을 켜면 Fallback 결과, 끄면 정상 결과 (tasks 3.2)', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: '예시 데이터 채우기' })[0])
    await user.click(screen.getByRole('switch'))

    await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))
    await finishDiagnosis()
    let result = screen.getByRole('region', { name: '진단 결과 미리보기' })
    expect(result.textContent).toContain('쉬운 설명을 만들지 못했어요')
    expect(within(result).getByRole('button', { name: '설명 다시 만들기' })).toBeTruthy()

    await user.click(screen.getByRole('switch'))
    await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))
    await finishDiagnosis()
    result = screen.getByRole('region', { name: '진단 결과 미리보기' })
    expect(result.textContent).not.toContain('쉬운 설명을 만들지 못했어요')
  })

  it('버튼을 빠르게 두 번 눌러도 진단은 한 번만 실행되고 처리 중에는 비활성이다 (tasks 3.3)', async () => {
    const spy = vi.spyOn(diagnoseModule, 'diagnose')
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: '예시 데이터 채우기' })[0])
    const btn = screen.getByRole('button', { name: '무료 진단 받기' })
    await user.dblClick(btn)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: '진단 중이에요' })).toHaveProperty('disabled', true)
    await finishDiagnosis()
    expect(screen.getByRole('button', { name: '무료 진단 받기' })).toHaveProperty('disabled', false)
  })

  it('오류가 나면 오류 문구 + [다시 시도] + 다른 방법이 보이고 입력은 남는다 (5대 상태 Error)', async () => {
    vi.spyOn(diagnoseModule, 'diagnose').mockRejectedValueOnce(new Error('network'))
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    await user.click(screen.getAllByRole('button', { name: '예시 데이터 채우기' })[0])
    await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('연결이 끊겼어요')
    expect(alert.textContent).toContain('다른 주소로')
    expect(screen.getByRole('region', { name: '진단 조건' }).textContent).toContain('와우산로 120')

    await user.click(within(alert).getByRole('button', { name: '다시 시도' }))
    await finishDiagnosis()
    expect(screen.getByRole('region', { name: '진단 결과 미리보기' })).toBeTruthy()
  })

  it('시연 영역을 접으면 한 줄로 줄어든다', async () => {
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    render(<App />)
    const demo = screen.getByRole('complementary', { name: '시연용 컨트롤' })
    await user.click(within(demo).getByRole('button', { name: '접기' }))
    expect(within(demo).queryByRole('switch')).toBeNull()
    expect(within(demo).getByRole('button', { name: '펼치기' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '무료 진단 받기' })).toBeTruthy()
  })
})
