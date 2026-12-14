import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { PAY_FAIL } from './screens/ConsultScreens'
import { demo } from './test/demo'

/** 전문가 찾기 → 상세 → 예약 → 결제 → 확정 (Figma D1-3-2 ~ D1-3-5, 시연용 Mock 결제) */
beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})
const setup = () => {
  render(<App />)
  return userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
}
const btn = (name: string | RegExp) => screen.getByRole('button', { name })

async function toPayment(user: ReturnType<typeof setup>) {
  await user.click(within(screen.getByRole('navigation', { name: '주요 메뉴' })).getByRole('button', { name: '전문가 찾기' }))
  await user.click(screen.getAllByRole('button', { name: '프로필 및 예약 가능 시간 보기' })[0])
  expect(screen.getByRole('heading', { name: '전문가 상세' })).toBeTruthy()
  expect(document.body.textContent).toContain('상담에서 다룰 내용')
  await user.click(btn('상담 예약하기'))
  expect(screen.getByRole('heading', { name: '상담 예약' })).toBeTruthy()
  await user.click(btn('15:00 - 16:00'))
  expect(btn('15:00 - 16:00').getAttribute('aria-pressed')).toBe('true')
  await user.click(btn('상담 예약하기'))
  expect(screen.getByRole('heading', { name: '결제 확인' })).toBeTruthy()
}

describe('전문가 상담 여정', () => {
  it('상세 → 예약 → 결제: 필수 동의 2개 전에는 결제 불가, 결제하면 상담 확정과 신청 내역', async () => {
    const user = setup()
    fireEvent.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await toPayment(user)
    const pay = btn('300,000원 결제하기')
    expect(pay).toHaveProperty('disabled', true)
    await user.click(screen.getByRole('checkbox', { name: /예약 내용과 결제 금액/ }))
    expect(pay).toHaveProperty('disabled', true)
    await user.click(screen.getByRole('checkbox', { name: /취소·환불 기준/ }))
    await user.click(screen.getByRole('radio', { name: /카카오페이/ }))
    await user.click(pay)
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(screen.getByRole('heading', { name: '상담 확정' })).toBeTruthy()
    expect(document.body.textContent).toContain('상담 예약이 확정되었어요')
    expect(document.body.textContent).toContain('15:00 - 16:00')
    // 카드 번호 입력칸은 없다
    expect(document.querySelectorAll('input[autocomplete^="cc-"]')).toHaveLength(0)
    await user.click(btn('예약 내역 보기'))
    expect(screen.getByRole('heading', { level: 1, name: '설정' })).toBeTruthy()
    expect(within(screen.getByRole('list', { name: '상담 예약 내역' })).getByText(/15:00 - 16:00 · 김민수 전문가 · 결제 완료/)).toBeTruthy()
  })

  it('[오류 체험] 이 켜져 있으면 결제 실패 문구, 화면은 결제 확인 그대로', async () => {
    const user = setup()
    fireEvent.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(within(demo()).getByRole('tab', { name: /오류 체험/ }))
    await user.click(within(demo()).getByRole('switch'))
    await user.click(within(demo()).getByRole('button', { name: '닫기' }))
    await toPayment(user)
    await user.click(screen.getByRole('checkbox', { name: /예약 내용과 결제 금액/ }))
    await user.click(screen.getByRole('checkbox', { name: /취소·환불 기준/ }))
    await user.click(btn('300,000원 결제하기'))
    await act(() => vi.advanceTimersByTimeAsync(1000))
    expect(screen.getByRole('alert').textContent).toContain(PAY_FAIL)
    expect(screen.getByRole('heading', { name: '결제 확인' })).toBeTruthy()
  })

  it('상세에 상담 금액 2종, 예약에서 간단 질문(5,000원)을 고르면 결제 금액도 5,000원', async () => {
    const user = setup()
    fireEvent.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(within(screen.getByRole('navigation', { name: '주요 메뉴' })).getByRole('button', { name: '전문가 찾기' }))
    expect(document.body.textContent).toContain('상담 5,000원부터')
    await user.click(screen.getAllByRole('button', { name: '프로필 및 예약 가능 시간 보기' })[0])
    const prices = screen.getByRole('heading', { name: '상담 금액' }).parentElement!.textContent!
    expect(prices).toContain('간단 질문 1개5,000원')
    expect(prices).toContain('300,000원')
    await user.click(btn('상담 예약하기'))
    await user.click(screen.getByRole('radio', { name: /간단 질문 1개/ }))
    await user.click(btn('상담 예약하기'))
    expect(btn('5,000원 결제하기')).toBeTruthy()
  })
})
