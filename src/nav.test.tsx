import { act, cleanup, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { demo } from './test/demo'

/** 하단 메뉴바 (Figma 하단 탐색 249:977). MVP v1 은 [내 매물] 만 있고 나머지는 "준비 중이에요" 토스트 */

function setup() {
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
  render(<App />)
  return user
}
const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms)
  })
const nav = () => screen.getByRole('navigation', { name: '주요 메뉴' })
const navBtn = (name: string) => within(nav()).getByRole('button', { name })

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('하단 메뉴바', () => {
  it('시작 화면·분석 중·질문 작성 중에는 숨고, 주소 화면과 리포트에서는 [내 매물] 이 켜진 채 보인다', async () => {
    const user = setup()
    expect(screen.queryByRole('navigation', { name: '주요 메뉴' })).toBeNull()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    expect(navBtn('내 매물').getAttribute('aria-current')).toBe('page')
    await user.click(screen.getByRole('button', { name: '무료 진단 받기' }))
    expect(screen.queryByRole('navigation', { name: '주요 메뉴' })).toBeNull()
    await advance(3100)
    await act(async () => {
      screen.getByRole('button', { name: '리포트 보기' }).click()
    })
    expect(navBtn('내 매물').getAttribute('aria-current')).toBe('page')
    // 미확인 항목의 [전문가 상담 예약] → 전문가 찾기 탭
    await user.click(screen.getAllByRole('button', { name: '전문가 상담 예약' })[0])
    expect(navBtn('전문가 찾기').getAttribute('aria-current')).toBe('page')
  })

  it('매물 탐색: 지도 위 검색창과 매물 카드, 카드를 누르면 매물 상세 → [이 매물 진단하기] 로 진단 준비, 시트를 내리면 지도만', async () => {
    const user = setup()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(navBtn('매물 탐색'))
    expect(screen.getByRole('heading', { name: '매물 탐색' })).toBeTruthy()
    expect(navBtn('매물 탐색').getAttribute('aria-current')).toBe('page')
    const list = screen.getByRole('list', { name: '주변 매물' })
    const second = within(list).getAllByRole('button')[1]
    await user.click(second)
    expect(second.getAttribute('aria-pressed')).toBe('true')
    const detail = screen.getByRole('dialog')
    expect(detail.textContent).toContain('상세정보')
    expect(detail.textContent).toContain('학군')
    await user.click(within(detail).getByRole('button', { name: '닫기' }))
    // 시트 손잡이: 누르면 목록이 접혀 지도가 커지고, 다시 누르면 펼쳐진다
    const handle = screen.getByRole('button', { name: '목록 내리고 지도 크게 보기' })
    await user.click(handle)
    expect(handle.getAttribute('aria-expanded')).toBe('false')
    expect(screen.queryByRole('list', { name: '주변 매물' })).toBeNull()
    await user.click(screen.getByRole('button', { name: '매물 목록 펼치기' }))
    await user.click(within(screen.getByRole('list', { name: '주변 매물' })).getAllByRole('button')[1])
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: '이 매물 진단하기' }))
    expect(screen.getByRole('searchbox', { name: '진단할 건물 주소' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '무료 진단 받기' })).toBeTruthy()
  })

  it('전문가 찾기: 조건 칩·전문가 2명, 프로필 버튼은 전문가 상세로', async () => {
    const user = setup()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(navBtn('전문가 찾기'))
    expect(screen.getByRole('heading', { name: '전문가 찾기' })).toBeTruthy()
    expect(screen.getByRole('button', { name: '강남구' }).getAttribute('aria-pressed')).toBe('true')
    expect(screen.getByRole('heading', { name: '김민수 전문가' })).toBeTruthy()
    expect(screen.getByRole('heading', { name: '이지현 전문가' })).toBeTruthy()
    await user.click(screen.getAllByRole('button', { name: '프로필 및 예약 가능 시간 보기' })[0])
    expect(screen.getByRole('heading', { name: '전문가 상세' })).toBeTruthy()
  })

  it('설정: 로그인 전에는 로그아웃·회원탈퇴가 없고, 로그인하면 이름과 로그아웃이 보인다', async () => {
    const user = setup()
    await user.click(within(demo()).getByRole('button', { name: '예시 데이터 채우기' }))
    await user.click(navBtn('설정'))
    expect(screen.getByText('로그인해 주세요')).toBeTruthy()
    expect(screen.queryByRole('button', { name: /로그아웃/ })).toBeNull()
    for (const it of ['알림', '신청 내역', '1:1 문의', '공지사항', '이용약관', 'Q&A', '사용법'])
      expect(screen.getByRole('button', { name: new RegExp(`^${it}`) })).toBeTruthy()

    await user.click(screen.getByRole('button', { name: /로그인 · 회원가입/ }))
    const dialog = screen.getByRole('dialog', { name: '로그인' })
    await user.type(within(dialog).getByLabelText('이메일'), 'buildy@example.com')
    await user.type(within(dialog).getByLabelText('비밀번호'), 'demo-pass-1')
    await user.click(within(dialog).getByRole('button', { name: '로그인' }))
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText('buildy')).toBeTruthy()
    await user.click(screen.getByRole('button', { name: /로그아웃/ }))
    expect(screen.getByText('로그인해 주세요')).toBeTruthy()
  })
})
