import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import * as questionModule from './mocks/question'
import { SCENARIOS } from './mocks/scenarios'
import type { DiagnosisResult } from './mocks/types'
import {
  ALREADY_SENT,
  PARTNER_TEXT,
  PHONE_ERROR,
  PRIVACY_HINT,
  SEND_FAIL_TEXT,
  WAITLIST_EVENT,
  WAITLIST_NOTICE,
  buildMockAnswer,
  isValidPhone,
  maskPhone,
} from './question/rules'
import { DISCLAIMER } from './report/view'
import { getEvents, resetEvents, trackEvent } from './state/events'
import { demo } from './test/demo'

/** 이 진단이 모르는 것 + 전문가 질문 (unknowns-and-question) */

const withAddr = (s: keyof typeof SCENARIOS): DiagnosisResult => ({ ...structuredClone(SCENARIOS[s]), addressId: 'A1' })

describe('규칙 · Mock 데이터 (단위)', () => {
  beforeEach(() => resetEvents())

  it('모든 시나리오의 미확인 항목은 3개 이상, 이유 1줄과 추천 유형이 있다 (tasks 1.1)', () => {
    for (const s of Object.values(SCENARIOS)) {
      expect(s.unknowns.length).toBeGreaterThanOrEqual(3)
      for (const u of s.unknowns) {
        expect(u.reason.length).toBeGreaterThan(0)
        expect(u.reason).not.toContain('\n')
        expect(['데이터', '가격·거래', '세금·법률']).toContain(u.suggestedType)
      }
    }
  })

  it('가격·거래 Mock 답변: 본문에 금액 없음, 범위 + 비교 거래(거래일·금액·출처)만 (tasks 3.2)', () => {
    for (const s of ['S1_ENOUGH', 'S2_SHORTAGE', 'S3_AI_FAIL'] as const) {
      const a = buildMockAnswer({ type: '가격·거래', label: '주변 개발 계획', text: 'q', maskedPhone: 'x' }, withAddr(s))
      expect(a.credential).toBe('빌디 매니저 · 공인중개사')
      expect(a.body).not.toMatch(/\d+억|적정가|추정가|예상 가격/)
      expect(a.comps.length).toBe(3)
      for (const c of a.comps) {
        expect(c.sourceName).toContain('국토교통부')
        expect(c.dealDate).toMatch(/^\d{4}-\d{2}$/)
      }
      if (s === 'S2_SHORTAGE') expect(a.range).toBeNull()
      else expect(a.range!.min).toBeLessThan(a.range!.max)
    }
  })

  it('데이터 Mock 답변은 빌디 매니저, 금액 없음', () => {
    const a = buildMockAnswer({ type: '데이터', label: null, text: 'q', maskedPhone: 'x' }, withAddr('S1_ENOUGH'))
    expect(a.credential).toBe('빌디 매니저')
    expect(a.range).toBeNull()
    expect(a.comps).toHaveLength(0)
  })

  it('휴대폰 번호: 010 으로 시작하는 11자리만, 가운데 가림', () => {
    expect(isValidPhone('01012345678')).toBe(true)
    expect(isValidPhone('0101234')).toBe(false)
    expect(isValidPhone('01112345678')).toBe(false)
    expect(maskPhone('01012345678')).toBe('010-****-5678')
  })

  it('trackEvent 는 메모리에만 쌓인다 (tasks 3.3)', () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    trackEvent('x', { a: '1' })
    expect(getEvents()).toHaveLength(1)
    expect(getEvents()[0]).toMatchObject({ name: 'x', props: { a: '1' } })
    expect(fetchSpy).not.toHaveBeenCalled()
    expect(localStorage.length + sessionStorage.length).toBe(0)
    fetchSpy.mockRestore()
  })
})

/* ── 화면 흐름 ── */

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

/** 매니저 무료 질문은 데이터 부족·오류 리포트에서만 (기본: 성수이로 = 데이터 부족) */
async function openReport(user: User, search: string | undefined = '성수이로') {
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

const unknownItem = (label: string) =>
  within(screen.getByRole('list', { name: '이 진단이 모르는 것' }))
    .getAllByRole('listitem')
    .find((li) => li.querySelector('strong')?.textContent === label)!

const managerBtn = () => screen.getByRole('button', { name: '매니저에게 무료로 물어보기' })
const typeBtn = (t: string) => screen.getByRole('button', { name: new RegExp(`^${t}`) })
const next = () => screen.getByRole('button', { name: '다음' })
const phoneInput = () => screen.getByLabelText('휴대폰 번호') as HTMLInputElement
const consentBox = () => screen.getByRole('checkbox', { name: /개인정보 수집·이용 동의 \(필수\)/ })
const sendBtn = () => screen.getByRole('button', { name: /질문 보내기|질문을 보내는 중/ })

/** 항목에서 질문 → 2단계 → 3단계 입력까지 */
async function fillQuestion(user: User, type = '데이터', phone = '01012345678') {
  await user.click(managerBtn())
  if (type !== '데이터') await user.click(typeBtn(type))
  await user.click(next())
  await user.type(screen.getByLabelText('질문 내용'), '임차인 계약 기간이 언제까지인가요?')
  await user.click(next())
  await user.type(phoneInput(), phone)
  await user.click(consentBox())
}

describe('질문 흐름 (화면)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true })
    resetEvents()
  })
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
    localStorage.clear()
    sessionStorage.clear()
  })

  it.each([
    ['① 정상', null],
    ['② 데이터 부족', '성수이로'],
    ['③ Fallback', '도산대로'],
  ])('%s 리포트: 고지 위에 미확인 항목 3개 이상 + 상자 아래 [전문가 상담 예약] 1개 (tasks 1.2)', async (_, search) => {
    const user = setup()
    await openReport(user, search ?? undefined)
    const list = screen.getByRole('list', { name: '이 진단이 모르는 것' })
    const items = within(list).getAllByRole('listitem')
    expect(items.length).toBeGreaterThanOrEqual(3)
    for (const li of items) expect(within(li).queryByRole('button')).toBeNull()
    const box = list.closest('section')!
    expect(within(box).getAllByRole('button', { name: '전문가 상담 예약' })).toHaveLength(1)
    const disclaimer = screen.getByText(DISCLAIMER)
    expect(list.compareDocumentPosition(disclaimer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('정상 리포트에는 매니저 무료 질문이 없고, [전문가 상담 예약] → 분야 3개 중 고르기 → 예약 화면 (분야·관련 항목이 추가 질문에 채워짐)', async () => {
    const user = setup()
    await openReport(user, undefined)
    await user.click(screen.getByRole('button', { name: '다른 건물 진단하기' }))
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))
    await advance(3100)
    await act(async () => {
      screen.getByRole('button', { name: '리포트 보기' }).click()
    })
    expect(screen.queryByRole('button', { name: '매니저에게 무료로 물어보기' })).toBeNull()
    expect(unknownItem('주변 개발 계획')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: '전문가 상담 예약' }))
    expect(screen.getByRole('heading', { name: '전문가 상담 예약' })).toBeTruthy()
    for (const t of ['데이터', '가격·거래', '세금·법률']) expect(typeBtn(t)).toBeTruthy()
    const go = screen.getByRole('button', { name: '다음 · 예약하기' })
    expect(go).toHaveProperty('disabled', true)
    await user.click(typeBtn('가격·거래'))
    await user.click(go)
    expect(screen.getByRole('heading', { name: '상담 예약' })).toBeTruthy()
    const extra = (screen.getByLabelText('추가 질문') as HTMLTextAreaElement).value
    expect(extra.startsWith('[가격·거래]')).toBe(true)
    expect(extra).toContain('주변 개발 계획')
    // [이전] 은 분야 고르기로
    await user.click(screen.getByRole('button', { name: '이전 단계로' }))
    expect(screen.getByRole('heading', { name: '전문가 상담 예약' })).toBeTruthy()
  })

  it('데이터 부족 리포트의 [매니저에게 무료로 물어보기] 에서 들어오면 데이터 유형 선택, 유형은 바꿀 수 있다 · 유형 3종 설명 (tasks 2.1, 2.3)', async () => {
    const user = setup()
    await openReport(user)
    await user.click(managerBtn())

    expect(screen.getByText(/1\/3/)).toBeTruthy()
    expect(typeBtn('데이터').getAttribute('aria-pressed')).toBe('true')
    expect(typeBtn('데이터').textContent).toContain('빌디 매니저가 24시간 안에 무료로 답해요')
    expect(typeBtn('가격·거래').textContent).toContain('공인중개사 자격이 있는 빌디 매니저')
    expect(typeBtn('가격·거래').textContent).toContain('가격은 범위와 비교 거래로만 알려 드려요')
    expect(typeBtn('세금·법률').textContent).toContain('빌디는 직접 답하지 않고 제휴 전문가를 안내해요')
    await user.click(typeBtn('가격·거래'))
    expect(typeBtn('가격·거래').getAttribute('aria-pressed')).toBe('true')
    expect(typeBtn('데이터').getAttribute('aria-pressed')).toBe('false')
  })

  it('세금·법률을 고르면 파트너 안내만, 질문·연락처 입력란 없음 (tasks 2.3)', async () => {
    const user = setup()
    await openReport(user)
    await user.click(managerBtn())
    await user.click(typeBtn('세금·법률'))
    expect(typeBtn('세금·법률').getAttribute('aria-pressed')).toBe('true')
    await user.click(next())
    expect(screen.getByText(PARTNER_TEXT)).toBeTruthy()
    expect(document.querySelector('textarea, input[type=tel]')).toBeNull()
    expect(document.querySelector('.app__sheet')!.textContent).not.toContain('답변')
    await user.click(screen.getByRole('button', { name: '리포트로 돌아가기' }))
    expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
  })

  it('질문 500자 제한: 빈 입력이면 [다음] 비활성, 초과 붙여 넣기는 500자까지, 개인정보 안내 (tasks 2.4)', async () => {
    const user = setup()
    await openReport(user)
    await user.click(managerBtn())
    await user.click(next())
    expect(screen.getByText(/2\/3/)).toBeTruthy()
    expect(next()).toHaveProperty('disabled', true)
    expect(screen.getByText(PRIVACY_HINT)).toBeTruthy()
    expect(screen.getByText('0/500')).toBeTruthy()

    const area = screen.getByLabelText('질문 내용') as HTMLTextAreaElement
    fireEvent.change(area, { target: { value: '가'.repeat(600) } })
    expect(area.value).toHaveLength(500)
    expect(screen.getByText('500/500')).toBeTruthy()
    expect(next()).toHaveProperty('disabled', false)

    fireEvent.change(area, { target: { value: '   ' } })
    expect(next()).toHaveProperty('disabled', true)
  })

  it('잘못된 번호 오류 문구 + 아이콘, 동의 전 [질문 보내기] 비활성, [내용 보기] (tasks 2.5)', async () => {
    const user = setup()
    await openReport(user)
    await user.click(managerBtn())
    await user.click(next())
    await user.type(screen.getByLabelText('질문 내용'), '질문')
    await user.click(next())

    await user.type(phoneInput(), '0101234')
    await user.tab()
    const err = screen.getByText(PHONE_ERROR)
    expect(err.parentElement!.textContent).toContain('⚠')
    expect(phoneInput().getAttribute('aria-invalid')).toBe('true')

    await user.clear(phoneInput())
    await user.type(phoneInput(), '010-1234-5678')
    expect(phoneInput().value).toBe('01012345678')
    expect(screen.queryByText(PHONE_ERROR)).toBeNull()
    expect(sendBtn()).toHaveProperty('disabled', true) // 동의 전

    await user.click(screen.getByRole('button', { name: '내용 보기' }))
    expect(document.body.textContent).toMatch(/수집 항목휴대폰 번호/)
    expect(document.body.textContent).toMatch(/이용 목적/)
    expect(document.body.textContent).toMatch(/보유 기간/)
    expect(document.body.textContent).not.toMatch(/광고/)

    await user.click(consentBox())
    expect(sendBtn()).toHaveProperty('disabled', false)
  })

  it('[이전] 으로 단계를 오가도 유형·질문·연락처가 남아 있다', async () => {
    const user = setup()
    await openReport(user)
    await fillQuestion(user)
    await user.click(screen.getByRole('button', { name: '이전' }))
    expect((screen.getByLabelText('질문 내용') as HTMLTextAreaElement).value).toBe('임차인 계약 기간이 언제까지인가요?')
    await user.click(screen.getByRole('button', { name: '이전' }))
    expect(typeBtn('데이터').getAttribute('aria-pressed')).toBe('true')
    await user.click(next())
    await user.click(next())
    expect(phoneInput().value).toBe('01012345678')
    expect(consentBox()).toHaveProperty('checked', true)
  })

  it('접수: 두 번 눌러도 1번만, 가린 번호와 안내, 연락처는 저장소·네트워크·화면 어디에도 없다 (tasks 2.6, 2.7)', async () => {
    const spy = vi.spyOn(questionModule, 'submitQuestion')
    const fetchSpy = vi.spyOn(globalThis, 'fetch')
    const user = setup()
    await openReport(user)
    await fillQuestion(user)
    await user.dblClick(sendBtn())
    expect(sendBtn().textContent).toBe('질문을 보내는 중')
    expect(sendBtn()).toHaveProperty('disabled', true)
    await advance(900)

    expect(spy).toHaveBeenCalledTimes(1)
    expect(JSON.stringify(spy.mock.calls[0][0])).not.toContain('01012345678')
    expect(screen.getByRole('heading', { name: '질문을 보냈어요' })).toBeTruthy()
    expect(document.body.textContent).toContain('24시간 안에 답변이 오면 알림톡으로 알려 드려요')
    const sent = screen.getByRole('heading', { name: '보낸 질문' }).parentElement!
    expect(sent.textContent).toContain('데이터')
    expect(sent.textContent).toContain('임차인 계약 기간이 언제까지인가요?')
    expect(sent.textContent).toContain('임차인 계약 기간이 언제까지인가요?')
    expect(sent.textContent).toContain('010-****-5678')
    expect(document.body.innerHTML).not.toContain('01012345678')
    expect(localStorage.length + sessionStorage.length).toBe(0)
    expect(fetchSpy).not.toHaveBeenCalled()
    // 답변 전 Empty 상태
    expect(document.body.textContent).toContain('매니저가 확인하고 있어요')
    expect(document.body.textContent).toContain('보통 24시간 안에 답해요')
  })

  it('접수 실패([오류 Fallback 체험]): 실패 문구 + [다시 시도], 입력 유지, 다시 시도하면 접수 (tasks 2.6)', async () => {
    const user = setup()
    await openReport(user)
    await fillQuestion(user)
    await user.click(within(demo()).getByRole('tab', { name: '오류 체험' }))
    await user.click(within(demo()).getByRole('switch'))
    await user.click(sendBtn())
    await advance(900)
    const alert = screen.getByRole('alert')
    expect(alert.textContent).toContain(SEND_FAIL_TEXT)
    expect(phoneInput().value).toBe('01012345678')
    expect(consentBox()).toHaveProperty('checked', true)

    await user.click(within(demo()).getByRole('switch'))
    await user.click(within(alert).getByRole('button', { name: '다시 시도' }))
    await advance(900)
    expect(screen.getByRole('heading', { name: '질문을 보냈어요' })).toBeTruthy()
  })

  it('진단 1건당 무료 질문 1개: 두 번째 시도는 "이미 보냈어요" + 보낸 질문 + 대기 신청 (tasks 2.8)', async () => {
    const user = setup()
    await openReport(user)
    await fillQuestion(user)
    await user.click(sendBtn())
    await advance(900)
    await user.click(screen.getByRole('button', { name: '리포트로 돌아가기' }))

    await user.click(managerBtn())
    expect(screen.queryByRole('heading', { name: '전문가에게 질문' })).toBeNull()
    expect(screen.getByText(ALREADY_SENT)).toBeTruthy()
    expect(screen.getByRole('heading', { name: '보낸 질문' }).parentElement!.textContent).toContain('임차인 계약 기간이 언제까지인가요?')
    expect(screen.getByRole('button', { name: '심층 질문 5,000원 · 대기 신청' })).toBeTruthy()

    // 새 진단을 하면 다시 1개
    await user.click(screen.getByRole('button', { name: '리포트로 돌아가기' }))
    await user.click(screen.getByRole('button', { name: '다른 건물 진단하기' }))
    await openReport(user)
    await user.click(managerBtn())
    expect(screen.getByRole('heading', { name: '전문가에게 질문' })).toBeTruthy()
  })

  it('[답변 도착 체험] → 가격·거래 답변(공인중개사 · 시각 · 시연용 라벨 · 범위 · 비교 거래 · 👍/👎) (tasks 3.1)', async () => {
    const user = setup()
    await openReport(user)
    const arrive = () => within(demo()).getByRole('button', { name: '답변 도착 체험' })
    expect(arrive()).toHaveProperty('disabled', true) // 질문 전

    await fillQuestion(user, '가격·거래')
    await user.click(sendBtn())
    await advance(900)
    expect(screen.queryByRole('heading', { name: /답변/ })).toBeNull()
    await user.click(arrive())

    const card = screen.getByRole('heading', { name: /^답변/ }).parentElement!
    expect(card.textContent).toContain('시연용 예시 답변')
    expect(card.textContent).toContain('빌디 매니저 · 공인중개사')
    expect(card.textContent).toMatch(/오늘 오전 \d+:\d+/)
    // 데이터 부족 건물이라 가격 범위 없이 비교 거래만 (tasks 3.2)
    expect(card.textContent).not.toMatch(/\d+억 ~ \d+억 원/)
    expect(within(card).getAllByRole('listitem')).toHaveLength(3)
    // 금액은 범위·비교 거래 안에서만
    const walker = document.createTreeWalker(card, NodeFilter.SHOW_TEXT)
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (/\d+억/.test(n.textContent ?? '')) expect(n.parentElement!.closest('[data-price]')).not.toBeNull()
    }
    const up = within(card).getByRole('button', { name: '도움이 됐어요' })
    await user.click(up)
    expect(up.getAttribute('aria-pressed')).toBe('true')
    expect(within(card).getByRole('button', { name: '도움이 안 됐어요' }).getAttribute('aria-pressed')).toBe('false')
  })

  it('대기 신청: 결제 없이 안내 + "대기 신청 완료" 비활성, 이벤트 1건(질문 유형 포함), 다시 눌러도 그대로 (tasks 3.3, 3.4)', async () => {
    const user = setup()
    await openReport(user)
    await fillQuestion(user)
    await user.click(sendBtn())
    await advance(900)
    await user.click(within(demo()).getByRole('button', { name: '답변 도착 체험' }))
    expect(within(demo()).getByText('기록된 이벤트 0건')).toBeTruthy()

    const btn = screen.getByRole('button', { name: '심층 질문 5,000원 · 대기 신청' })
    await user.dblClick(btn)
    expect(screen.getByText(WAITLIST_NOTICE)).toBeTruthy()
    const done = screen.getByRole('button', { name: '대기 신청 완료' })
    expect(done).toHaveProperty('disabled', true)
    await user.click(done)
    expect(getEvents()).toHaveLength(1)
    expect(getEvents()[0]).toMatchObject({ name: WAITLIST_EVENT, props: { questionType: '데이터' } })
    expect(within(demo()).getByText('기록된 이벤트 1건')).toBeTruthy()
    expect(document.querySelectorAll('input')).toHaveLength(0) // 결제·개인정보 입력 없음 (시연 토글은 [오류 체험] 탭 안)
  })
})

describe('조사', () => {
  it('받침에 맞춰 은/는, 을/를', async () => {
    const { josa } = await import('./question/rules')
    expect(josa('임차인 계약 조건', '은', '는')).toBe('임차인 계약 조건은')
    expect(josa('주변 개발 계획', '을', '를')).toBe('주변 개발 계획을')
    expect(josa('내부 하자·수선 이력', '은', '는')).toBe('내부 하자·수선 이력은')
    expect(josa('문의하신 내용', '을', '를')).toBe('문의하신 내용을')
    expect(josa('세금 부담 비교', '은', '는')).toBe('세금 부담 비교는')
  })
})
