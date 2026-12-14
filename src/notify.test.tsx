import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { demo } from './test/demo'
import { getAddress } from './mocks/addresses'
import { SCENARIOS } from './mocks/scenarios'
import {
  AD_WORDS,
  INFO_FOOTER,
  NOTIFY_CTA,
  NOTIFY_FAIL_TEXT,
  NOTIFY_PREVIEW_NOTE,
  buildNotifyMessage,
} from './notify/rules'

/** 결과 알림톡 (result-notification, US-07 · NFR-07 · SCRUM-71) */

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
const sendBtn = () => screen.getByRole('button', { name: '알림톡 보내기' })
const phoneInput = () => screen.getByLabelText('휴대폰 번호') as HTMLInputElement
const requiredConsent = () => screen.getByRole('checkbox', { name: /진단 결과 알림 수신 동의/ }) as HTMLInputElement
const marketingConsent = () => screen.getByRole('checkbox', { name: /시세 변동 알림/ }) as HTMLInputElement

async function openReport(user: User, search?: string) {
  await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
  if (search) {
    await user.click(screen.getByRole('button', { name: '다시 찾기' }))
    const input = screen.getByRole('searchbox', { name: '진단할 건물 주소' })
    await user.clear(input)
    await user.type(input, search)
    await user.click(within(screen.getByRole('list', { name: '주소 검색 결과' })).getAllByRole('button')[0])
  }
  await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))
  await advance(3100)
  await act(async () => {
    screen.getByRole('button', { name: '리포트 보기' }).click()
  })
  expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
}

/** 리포트 맨 아래 [결과 저장하기](또는 "저장됨 · …") → 선택 창의 [카카오톡으로 받기] */
async function openKakao(user: User) {
  await user.click(screen.getByRole('button', { name: /^(결과 저장하기|저장됨 · )/ }))
  await user.click(within(screen.getByRole('dialog', { name: '결과를 어떻게 남길까요?' })).getByRole('button', { name: new RegExp(NOTIFY_CTA) }))
}

async function fillForm(user: User) {
  await openKakao(user)
  await user.type(phoneInput(), '01012345678')
  await user.click(requiredConsent())
}

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.restoreAllMocks()
  localStorage.clear()
  sessionStorage.clear()
})

describe('결과 알림톡 진입과 동의', () => {
  it.each([
    ['① 정상', undefined],
    ['② 데이터 부족', '성수이로'],
    ['③ AI 설명 실패', '도산대로'],
  ])('%s 리포트 맨 아래 [결과 저장하기] 에서 카카오톡·계정 중 고른다 (tasks 1.1)', async (_, search) => {
    const user = setup()
    await openReport(user, search)
    await user.click(screen.getByRole('button', { name: '결과 저장하기' }))
    const sheet = screen.getByRole('dialog', { name: '결과를 어떻게 남길까요?' })
    expect(within(sheet).getByRole('button', { name: /카카오톡으로 받기/ })).toBeTruthy()
    expect(within(sheet).getByRole('button', { name: /내 계정에 저장/ })).toBeTruthy()
    // 리포트 중간에는 따로 카드가 없다
    expect(screen.queryByRole('heading', { name: '결과를 카카오톡으로 받기' })).toBeNull()
  })

  it('잘못된 번호는 오류, 필수 동의 전에는 [알림톡 보내기] 비활성, 광고성은 기본 꺼짐·선택 (tasks 1.2)', async () => {
    const user = setup()
    await openReport(user)
    await openKakao(user)
    expect(screen.getByRole('heading', { name: '결과 알림톡 받기' })).toBeTruthy()

    await user.type(phoneInput(), '0101234')
    await user.tab()
    expect(screen.getByText('휴대폰 번호를 다시 확인해 주세요')).toBeTruthy()

    await user.clear(phoneInput())
    await user.type(phoneInput(), '010-1234-5678')
    expect(phoneInput().value).toBe('01012345678')
    expect(sendBtn()).toHaveProperty('disabled', true)

    expect(marketingConsent().checked).toBe(false)
    await user.click(requiredConsent())
    expect(sendBtn()).toHaveProperty('disabled', false)

    await user.click(screen.getByRole('button', { name: '내용 보기' }))
    for (const k of ['받는 내용', '수집 항목', '이용 목적', '보유 기간']) expect(screen.getByText(k)).toBeTruthy()
  })
})

describe('Mock 발송', () => {
  it('보내면 가린 번호 + 보낸 시각 + 알림톡 미리보기, 전체 번호는 화면에 없다 (tasks 2.2)', async () => {
    const user = setup()
    await openReport(user)
    await fillForm(user)
    await user.click(sendBtn())
    expect(screen.getByRole('button', { name: '보내는 중' })).toHaveProperty('disabled', true) // 처리 중
    await advance(900)

    expect(screen.getByRole('heading', { name: '알림톡을 보냈어요' })).toBeTruthy()
    expect(document.body.textContent).toContain('010-****-5678')
    expect(document.body.textContent).toMatch(/(오전|오후) \d{1,2}:\d{2}/)
    expect(screen.getByText(NOTIFY_PREVIEW_NOTE)).toBeTruthy()
    const msg = screen.getByRole('article', { name: '알림 메시지' })
    expect(msg.textContent).toContain('[빌디] 진단 결과 안내')
    expect(msg.textContent).toContain('종합 판단: ▲ 주의 (신뢰도 높음)')
    expect(msg.textContent).toContain(INFO_FOOTER)
    expect(document.body.innerHTML).not.toContain('01012345678')
    expect(JSON.stringify({ ...localStorage })).not.toContain('5678')
    expect(JSON.stringify({ ...sessionStorage })).not.toContain('5678')

    // 링크 → 리포트, 카드에 "보냄" 표시
    await user.click(within(msg).getByRole('button', { name: '리포트 다시 보기' }))
    expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '저장됨 · 카카오톡' })).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '저장됨 · 카카오톡' }))
    expect(screen.getByRole('dialog').textContent).toContain('보냄 · 010-****-5678')
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: /카카오톡으로 받기/ }))
    expect(screen.getByRole('heading', { name: '알림톡을 보냈어요' })).toBeTruthy()
  })

  it('정보성 템플릿: 모든 시나리오 메시지에 광고 문구가 없고 정보성 안내가 있다 (tasks 2.1)', () => {
    const address = getAddress('A1')!
    for (const result of Object.values(SCENARIOS)) {
      const m = buildNotifyMessage({ ...result, addressId: 'A1' }, address, '꼬마빌딩')
      const text = [m.title, ...m.lines, m.footer].join(' ')
      for (const w of AD_WORDS) expect(text).not.toContain(w)
      expect(m.footer).toBe(INFO_FOOTER)
    }
  })

  it('데이터 부족 메시지는 가격 대신 판단 보류 안내 (tasks 2.1)', async () => {
    const user = setup()
    await openReport(user, '성수이로')
    await fillForm(user)
    await user.click(sendBtn())
    await advance(900)
    const msg = screen.getByRole('article', { name: '알림 메시지' })
    expect(msg.textContent).toContain('비교 거래가 부족해 판단을 보류했어요')
    expect(msg.textContent).not.toMatch(/\d+억/)
  })

  it('실패([오류 Fallback 체험]) → 사이트 알림함 저장 + [다시 보내기], 끄고 다시 보내면 발송 (tasks 2.3)', async () => {
    const user = setup()
    await openReport(user)
    await user.click(within(demo()).getByRole('tab', { name: '오류 체험' }))
    await user.click(within(demo()).getByRole('switch'))
    await fillForm(user)
    await user.click(sendBtn())
    await advance(900)

    expect(screen.getByRole('heading', { name: '알림함에 저장했어요' })).toBeTruthy()
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain(NOTIFY_FAIL_TEXT)
    expect(screen.getByRole('article', { name: '알림 메시지' }).textContent).toContain('[빌디] 진단 결과 안내')

    // 리포트로 돌아가도 [저장됨 · 알림함] → 카카오톡으로 받기 로 다시 열 수 있다
    await user.click(screen.getByRole('button', { name: '리포트로 돌아가기' }))
    expect(screen.getByRole('button', { name: '저장됨 · 알림함' })).toBeTruthy()
    await openKakao(user)
    expect(screen.getByRole('heading', { name: '알림함에 저장했어요' })).toBeTruthy()

    await user.click(within(demo()).getByRole('switch'))
    await user.click(within(screen.getByRole('alert')).getByRole('button', { name: '다시 보내기' }))
    await advance(900)
    expect(screen.getByRole('heading', { name: '알림톡을 보냈어요' })).toBeTruthy()
  })

  it('새 진단을 시작하면 알림 상태가 초기화된다', async () => {
    const user = setup()
    await openReport(user)
    await fillForm(user)
    await user.click(sendBtn())
    await advance(900)
    await user.click(screen.getByRole('button', { name: '리포트로 돌아가기' }))
    await user.click(screen.getByRole('button', { name: '다른 건물 진단하기' }))
    await openReport(user)
    expect(screen.getByRole('button', { name: '결과 저장하기' })).toBeTruthy()
  })
})
