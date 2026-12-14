import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { CONSENT_REQUIRED, LOGIN_FAIL, SIGNUP_NEED } from './screens/AuthModal'
import { demo } from './test/demo'

/** 리포트 [결과 저장하기] → [내 계정에 저장] → 로그인 / 회원가입 / 비밀번호 재설정 (Figma D0-3-1~3, 시연용) */

function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<App />)
  return user
}
type User = ReturnType<typeof setup>
const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
const dialog = () => screen.getByRole('dialog')
const toastText = () => within(screen.getByRole('navigation', { name: '주요 메뉴' })).getByRole('status').textContent

async function chooseAccount(user: User) {
  await user.click(screen.getByRole('button', { name: /^(결과 저장하기|저장됨 · )/ }))
  await user.click(within(screen.getByRole('dialog', { name: '결과를 어떻게 남길까요?' })).getByRole('button', { name: /내 계정에 저장/ }))
}

async function openReport(user: User) {
  await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
  await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))
  await advance(3100)
  await act(async () => {
    screen.getByRole('button', { name: '리포트 보기' }).click()
  })
}

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('내 계정에 매물 저장', () => {
  it('로그인 안 했으면 로그인 창 → 로그인하면 저장되고 버튼이 "저장됨 · 계정" 으로 바뀐다', async () => {
    const user = setup()
    await openReport(user)
    await chooseAccount(user)
    expect(within(dialog()).getByRole('heading', { name: '로그인' })).toBeTruthy()
    await user.type(within(dialog()).getByLabelText('이메일'), 'buildy@example.com')
    await user.type(within(dialog()).getByLabelText('비밀번호'), 'demo-pass-1')
    await user.click(within(dialog()).getByRole('button', { name: '로그인' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(toastText()).toBe('로그인하고 매물을 저장했어요')
    expect(screen.getByRole('button', { name: '저장됨 · 계정' })).toBeTruthy()
    // 다시 고르면 이미 저장했다고 알려 준다
    await chooseAccount(user)
    expect(toastText()).toBe('이미 내 계정에 저장한 매물이에요')
  })

  it('[오류 체험] 이 켜져 있으면 로그인 실패 문구가 보이고 창은 그대로', async () => {
    const user = setup()
    await openReport(user)
    await user.click(within(demo()).getByRole('tab', { name: '오류 체험' }))
    await user.click(within(demo()).getByRole('switch'))
    await chooseAccount(user)
    await user.type(within(dialog()).getByLabelText('이메일'), 'buildy@example.com')
    await user.type(within(dialog()).getByLabelText('비밀번호'), 'demo-pass-1')
    await user.click(within(dialog()).getByRole('button', { name: '로그인' }))
    expect(within(dialog()).getByRole('alert').textContent).toBe(LOGIN_FAIL)
    expect(within(dialog()).getByLabelText('비밀번호').getAttribute('aria-invalid')).toBe('true')
  })

  it('회원가입: 입력 없으면 안내, 가입 완료 창에서 카카오톡 받기를 고르지 않으면 오류, 예를 고르면 저장 후 번호 입력으로', async () => {
    const user = setup()
    await openReport(user)
    await chooseAccount(user)
    await user.click(within(dialog()).getByRole('button', { name: '회원가입' }))
    expect(within(dialog()).getByRole('alert').textContent).toBe(SIGNUP_NEED)

    await user.type(within(dialog()).getByLabelText('이메일'), 'new@example.com')
    await user.type(within(dialog()).getByLabelText('비밀번호'), 'demo-pass-1')
    await user.click(within(dialog()).getByRole('button', { name: '회원가입' }))
    expect(within(dialog()).getByRole('heading', { name: '회원가입 완료' })).toBeTruthy()
    await user.click(within(dialog()).getByRole('button', { name: '매물 저장하기' }))
    expect(within(dialog()).getByRole('alert').textContent).toBe(CONSENT_REQUIRED)
    await user.click(within(dialog()).getByRole('radio', { name: '예' }))
    await user.click(within(dialog()).getByRole('button', { name: '매물 저장하기' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    // "카카오톡으로도 받기: 예" → 번호 입력 화면으로 이어짐
    expect(screen.getByRole('heading', { name: '결과 알림톡 받기' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '이전 단계로' }))
    expect(screen.getByRole('button', { name: '저장됨 · 계정' })).toBeTruthy()
  })

  it('ID/PW 찾기 → 비밀번호 재설정 → 로그인으로 돌아가기, Esc 로 닫힘', async () => {
    const user = setup()
    await openReport(user)
    await chooseAccount(user)
    await user.click(within(dialog()).getByRole('button', { name: 'ID/PW 찾기' }))
    expect(within(dialog()).getByRole('heading', { name: '비밀번호 재설정' })).toBeTruthy()
    const send = within(dialog()).getByRole('button', { name: '재설정 링크 보내기' })
    expect(send).toHaveProperty('disabled', true)
    await user.type(within(dialog()).getByLabelText('이메일'), 'buildy@example.com')
    await user.click(send)
    expect(within(dialog()).getByRole('status').textContent).toContain('재설정 링크를 보냈어요')
    await user.click(within(dialog()).getByRole('button', { name: '로그인으로 돌아가기' }))
    expect(within(dialog()).getByRole('heading', { name: '로그인' })).toBeTruthy()
    await user.keyboard('{Escape}')
    expect(screen.queryByRole('dialog')).toBeNull()
  })
})
