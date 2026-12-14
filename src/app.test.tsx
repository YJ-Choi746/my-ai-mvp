import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import * as diagnoseModule from './mocks/diagnose'
import { demo } from './test/demo'

/** 실제 지연(3초) 대신 가짜 타이머로 진단을 끝까지 진행 */
async function finishDiagnosis() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(3100) // 진단 3초
  })
  // 자동으로 넘어가지 않으므로 [리포트 보기] 를 직접 누른다
  await act(async () => {
    screen.getByRole('button', { name: '리포트 보기' }).click()
  })
}

function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<App />)
  return user
}

const startBtn = () => screen.getByRole('button', { name: '무료 진단 받기' })

describe('앱 틀과 시연 컨트롤 (app-shell-and-demo)', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('[예시 데이터 채우기] 를 누르면 조건·주소가 채워진 주소 화면으로 가고 진단 버튼이 활성화된다', async () => {
    const user = setup()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))

    expect(screen.getByRole('heading', { name: '주소 확인' })).toBeTruthy()
    expect(screen.getByText('매매 · 꼬마빌딩 · 최대 40억 원')).toBeTruthy()
    expect(screen.getByRole('region', { name: '선택한 주소' }).textContent).toContain('와우산로 120')
    expect(startBtn()).toHaveProperty('disabled', false)
  })

  it('진단하면 단계 문구 3개가 보이고, 끝나면 정상 결과가 나온다', async () => {
    const user = setup()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(startBtn())

    const status = screen.getByRole('status', { name: '진단 단계' })
    for (const label of ['입력 확인 중', 'AI 분석 중', '결과 정리 중']) expect(status.textContent).toContain(label)
    await finishDiagnosis()
    expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
    expect(document.body.textContent).toContain('진단 완료 · 출처 3건')
    expect(document.body.textContent).not.toContain('쉬운 설명을 만들지 못했어요')
  })

  it('[오류 Fallback 체험] 을 켜면 Fallback 결과, 끄면 정상 결과', async () => {
    const user = setup()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(within(demo()).getByRole('tab', { name: '오류 체험' }))
    await user.click(screen.getByRole('switch'))
    expect(within(demo()).getByRole('tab', { name: '오류 체험 · 켜짐' })).toBeTruthy()
    await user.click(startBtn())
    await finishDiagnosis()
    expect(screen.getByRole('alert').textContent).toContain('쉬운 설명을 만들지 못했어요')
    expect(screen.getByRole('button', { name: '다시 시도' })).toBeTruthy()

    await user.click(screen.getByRole('switch'))
    await user.click(within(demo()).getByRole('tab', { name: '시연용' }))
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(startBtn())
    await finishDiagnosis()
    expect(document.body.textContent).not.toContain('쉬운 설명을 만들지 못했어요')
  })

  it('오류가 나면 오류 문구 + [다시 시도] + 다른 방법이 보이고 재시도할 수 있다 (5대 상태 Error)', async () => {
    vi.spyOn(diagnoseModule, 'diagnose').mockRejectedValueOnce(new Error('network'))
    const user = setup()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(startBtn())

    const alert = await screen.findByRole('alert')
    expect(alert.textContent).toContain('인터넷 연결이 끊겨 진단 자료를 받아 오지 못했어요')
    expect(alert.textContent).toContain('다른 건물 진단하기')
    await user.click(within(alert).getByRole('button', { name: '다시 시도' }))
    await finishDiagnosis()
    expect(screen.getByRole('heading', { name: '진단 리포트' })).toBeTruthy()
  })

  it('시연 도구는 오른쪽 위 [시연] 버튼으로 열고 닫고, 시연용 · 오류 체험은 탭으로 나뉜다', async () => {
    const user = setup()
    const aside = screen.getByRole('complementary', { name: '시연용 컨트롤' })
    const toggle = within(aside).getByRole('button', { name: '시연 도구' })
    // 처음에는 접혀 있어 화면을 가리지 않음
    expect(toggle.getAttribute('aria-expanded')).toBe('false')
    expect(within(aside).queryByRole('tablist')).toBeNull()
    expect(screen.getByRole('button', { name: '3분 무료 진단 받기' })).toBeTruthy()

    await user.click(toggle)
    const tab = (name: string) => within(aside).getByRole('tab', { name })
    expect(tab('시연용').getAttribute('aria-selected')).toBe('true')
    expect(within(aside).getByRole('button', { name: '예시 데이터 채우기' })).toBeTruthy()
    expect(within(aside).queryByRole('switch')).toBeNull()

    await user.click(tab('오류 체험'))
    expect(within(aside).getByRole('switch')).toBeTruthy()
    expect(within(aside).queryByRole('button', { name: '예시 데이터 채우기' })).toBeNull()

    await user.click(within(aside).getByRole('button', { name: '닫기' }))
    expect(within(aside).queryByRole('tablist')).toBeNull()
  })

  it('[예시 데이터 채우기] 를 누르면 시연 창이 닫히고 주소 화면으로 간다', async () => {
    const user = setup()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    const aside = screen.getByRole('complementary', { name: '시연용 컨트롤' })
    expect(within(aside).getByRole('button', { name: '시연 도구' }).getAttribute('aria-expanded')).toBe('false')
    expect(screen.getByRole('searchbox', { name: '진단할 건물 주소' })).toBeTruthy()
  })
})

describe('시작 안내 → 조건 선택 → 주소 선택 (address-input)', () => {
  beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
  afterEach(() => {
    cleanup()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  async function goToConditions(user: ReturnType<typeof setup>) {
    await user.click(screen.getByRole('button', { name: '3분 무료 진단 받기' }))
  }
  async function goToAddress(user: ReturnType<typeof setup>) {
    await goToConditions(user)
    await user.click(screen.getByRole('button', { name: '꼬마빌딩' }))
    await user.click(screen.getByRole('button', { name: '다음' }))
  }

  it('시작 안내에는 무료·3분, 사용법 3단계, 로그인 없음·참고 정보 안내가 있고 입력란이 없다 (tasks 1.1)', async () => {
    const user = setup()
    const main = screen.getByRole('main')
    expect(main.textContent).toContain('무료 · 약 3분')
    expect(within(main).getByRole('list', { name: '사용 방법' }).querySelectorAll('li')).toHaveLength(3)
    expect(main.textContent).toContain('로그인 없이 무료로 진단해요')
    expect(main.textContent).toContain('진단은 참고 정보예요')
    expect(main.querySelectorAll('input, textarea')).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /로그인/ })).toBeNull()

    await goToConditions(user)
    expect(screen.getByRole('heading', { name: '원하는 조건 입력' })).toBeTruthy()
  })

  it('조건 선택: 매매가 기본이고, 건물 유형을 골라야 [다음] 이 활성화된다 (tasks 2.1)', async () => {
    const user = setup()
    await goToConditions(user)
    expect(screen.getByRole('button', { name: '매매' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByText('선택한 조건은 다음 단계에서도 바꿀 수 있어요.')).toBeTruthy()
    expect(screen.getByRole('button', { name: '다음' })).toHaveProperty('disabled', true)

    await user.click(screen.getByRole('button', { name: '꼬마빌딩' }))
    expect(screen.getByRole('button', { name: '꼬마빌딩' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('button', { name: '다음' })).toHaveProperty('disabled', false)
  })

  it('예산 슬라이더를 40억 원으로 맞추면 "최대 40억 원" 으로 보인다', async () => {
    const user = setup()
    await goToConditions(user)
    const slider = screen.getByRole('slider', { name: '예산 (최대 매입가)' })
    act(() => {
      // jsdom 은 슬라이더 드래그를 지원하지 않아 값 변경 이벤트로 대신함
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!
      setter.call(slider, '40')
      slider.dispatchEvent(new Event('input', { bubbles: true }))
    })
    expect(screen.getByText('최대 40억 원')).toBeTruthy()
    expect(slider.getAttribute('aria-valuetext')).toBe('최대 40억 원')
  })

  it('전세·월세를 누르면 준비 중 안내가 뜨고 매매가 유지된다 (tasks 2.2)', async () => {
    const user = setup()
    await goToConditions(user)
    for (const name of ['전세', '월세']) {
      await user.click(screen.getByRole('button', { name }))
      expect(screen.getByRole('status').textContent).toContain('전세·월세 계약 진단은 곧 열려요')
      expect(screen.getByRole('button', { name }).getAttribute('aria-pressed')).toBe('false')
      expect(screen.getByRole('button', { name: '매매' }).getAttribute('aria-pressed')).toBe('true')
    }
  })

  it('주소: 목록에서 골라야만 [무료 진단 받기] 가 활성화된다 (tasks 3.1)', async () => {
    const user = setup()
    await goToAddress(user)
    const input = screen.getByRole('searchbox', { name: '진단할 건물 주소' })

    // 주소를 끝까지 입력만 한 상태
    await user.type(input, '서울 마포구 와우산로 120')
    expect(startBtn()).toHaveProperty('disabled', true)

    // 목록에서 고르기
    const list = screen.getByRole('list', { name: '주소 검색 결과' })
    await user.click(within(list).getByRole('button', { name: /와우산로 120/ }))
    expect(screen.getByRole('region', { name: '선택한 주소' }).textContent).toContain('도로명 · 건물명을 확인해 주세요')
    expect(startBtn()).toHaveProperty('disabled', false)

    // 글자를 다시 고치면 선택이 풀린다
    await user.type(input, '가')
    expect(startBtn()).toHaveProperty('disabled', true)
  })

  it('지번·건물명으로도 검색된다', async () => {
    const user = setup()
    await goToAddress(user)
    const input = screen.getByRole('searchbox', { name: '진단할 건물 주소' })
    await user.type(input, '서교동')
    expect(within(screen.getByRole('list', { name: '주소 검색 결과' })).getAllByRole('button')).toHaveLength(1)
    await user.clear(input)
    await user.type(input, '성수 공방빌딩')
    expect(screen.getByRole('list', { name: '주소 검색 결과' }).textContent).toContain('성수이로 77')
  })

  it('결과가 없으면 인라인 안내가 뜨고 검색어는 남는다 (tasks 3.2)', async () => {
    const user = setup()
    await goToAddress(user)
    const input = screen.getByRole('searchbox', { name: '진단할 건물 주소' }) as HTMLInputElement
    await user.type(input, '부산 해운대')
    expect(screen.getByRole('status').textContent).toContain('주소를 찾지 못했어요. 도로명이나 지번으로 다시 검색해 주세요.')
    expect(input.value).toBe('부산 해운대')
    expect(startBtn()).toHaveProperty('disabled', true)
  })

  it('베타 지역 밖 주소를 고르면 지역 안내가 뜨고 진단할 수 없다 (tasks 3.2)', async () => {
    const user = setup()
    await goToAddress(user)
    await user.type(screen.getByRole('searchbox', { name: '진단할 건물 주소' }), '한남동')
    await user.click(within(screen.getByRole('list', { name: '주소 검색 결과' })).getByRole('button'))
    expect(screen.getByRole('status').textContent).toContain('지금은 서울 마포구·성동구·강남구만 진단할 수 있어요.')
    expect(startBtn()).toHaveProperty('disabled', true)
  })

  it('[무료 진단 받기] 를 두 번 눌러도 진단은 한 번만 시작되고 로딩 화면으로 간다 (tasks 3.3)', async () => {
    const spy = vi.spyOn(diagnoseModule, 'diagnose')
    const user = setup()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    const btn = startBtn()
    await user.dblClick(btn)
    expect(spy).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('heading', { name: '진단 중 · 잠시만 기다려 주세요' })).toBeTruthy()
    expect(screen.getByRole('status', { name: '진단 단계' }).textContent).toContain('입력 확인 중')
  })

  it('시작 안내 → 진단 시작까지 개인정보 입력란이 0개다 (tasks 3.4)', async () => {
    const user = setup()
    const personal = () =>
      screen
        .queryAllByRole('textbox')
        .concat(screen.queryAllByRole('searchbox'))
        .filter((el) => /이름|연락처|전화|휴대폰|이메일|email|tel/i.test(
          `${el.getAttribute('aria-label') ?? ''} ${el.getAttribute('placeholder') ?? ''} ${el.getAttribute('type') ?? ''} ${(el as HTMLInputElement).labels?.[0]?.textContent ?? ''}`,
        ))
    const check = () => {
      expect(personal()).toHaveLength(0)
      expect(document.querySelectorAll('input[type=tel], input[type=email], input[type=password]')).toHaveLength(0)
    }
    check() // 시작 안내
    await goToConditions(user)
    check() // 조건 선택
    await user.click(screen.getByRole('button', { name: '꼬마빌딩' }))
    await user.click(screen.getByRole('button', { name: '다음' }))
    check() // 주소 선택
    await user.type(screen.getByRole('searchbox', { name: '진단할 건물 주소' }), '서교동')
    await user.click(within(screen.getByRole('list', { name: '주소 검색 결과' })).getByRole('button'))
    await user.click(startBtn())
    check() // 진단 시작 후
  })

  it('이전 단계로 돌아가도 고른 조건이 남아 있다', async () => {
    const user = setup()
    await goToAddress(user)
    await user.click(screen.getByRole('button', { name: '이전 단계로' }))
    expect(screen.getByRole('button', { name: '꼬마빌딩' }).getAttribute('aria-pressed')).toBe('true')
  })
})
